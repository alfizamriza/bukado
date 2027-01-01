import "server-only";
import QRCode from "qrcode";
import { isKipayQrisReady, kipayEnv } from "@/lib/env.server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { isKipayTrxId, kipayTimeToIso, kipayTransactionSchema, matchesKipayMode, type KipayTransaction } from "./kipay-core";

/*
 * Klien KiPay (server-ke-server).
 *
 * Mode website (KIPAY_IS_PRODUCTION) harus sama dengan mode transaksi. Pembayaran Sandbox
 * bisa disimulasikan tanpa uang oleh siapa pun yang punya API key, dan API key terlihat di
 * link pembayaran publik KiPay. Karena itu transaksi Sandbox selalu ditolak saat website
 * memakai Production, dan di mode Sandbox hanya melunasi pesanan milik ADMIN.
 * Jangan melonggarkan keduanya.
 */

const API = "https://api.kipay.biz.id/api/pay";

/** Jenis pembayaran yang tercatat di pesanan. */
export const KIPAY_SANDBOX_TYPE = "KIPAY_SANDBOX";
export const KIPAY_QRIS_TYPE = "KIPAY_QRIS";

type ApiResult = { ok: true; trx: KipayTransaction } | { ok: false; notFound: boolean; error: string };

const invalidTrx = { ok: false, notFound: true, error: "Nomor transaksi tidak valid." } as const;

/** API key ada di URL, jadi URL tidak pernah ikut dicatat ke log. */
async function call(path: string, body?: Record<string, unknown>): Promise<ApiResult> {
  const env = kipayEnv();
  if (!env) return { ok: false, notFound: false, error: "KIPAY_API_KEY belum diisi." };
  const fail = (error: string, notFound = false): ApiResult => ({ ok: false, notFound, error });
  try {
    const res = await fetch(`${API}/${env.apiKey}/transactions${path}`, {
      method: body ? "POST" : "GET",
      headers: { Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    });
    const json: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const message = (json as { error?: unknown } | null)?.error;
      console.error("[kipay] ditolak", res.status);
      return fail(`KiPay menolak (${res.status}): ${typeof message === "string" ? message.slice(0, 200) : "tanpa keterangan"}`, res.status === 404);
    }
    const parsed = kipayTransactionSchema.safeParse(json);
    if (!parsed.success) return fail("Jawaban KiPay tidak dikenali.");
    if (!matchesKipayMode(parsed.data, env.production)) {
      const mode = env.production ? "Production" : "Sandbox";
      console.error("[kipay] mode project tidak sama dengan KIPAY_IS_PRODUCTION");
      return fail(`Project KiPay tidak dalam mode ${mode}, sedangkan website memakai mode ${mode}.`);
    }
    return { ok: true, trx: parsed.data };
  } catch (err) {
    console.error("[kipay] gagal dihubungi", err instanceof Error ? err.name : "error");
    return fail("KiPay tidak bisa dihubungi. Coba lagi.");
  }
}

const validTrx = (trxId: string) => {
  const env = kipayEnv();
  return env !== null && isKipayTrxId(trxId, env.production);
};

export const createKipayTransaction = (orderCode: string, amount: number) => call("", { amount, note: orderCode });

export const fetchKipayTransaction = async (trxId: string): Promise<ApiResult> => (validTrx(trxId) ? call(`/${trxId}`) : invalidTrx);

export const simulateKipayPayment = async (trxId: string): Promise<ApiResult> =>
  validTrx(trxId) && !kipayEnv()?.production ? call(`/${trxId}/simulate`, { provider: "gopay" }) : invalidTrx;

/* ---------- QRIS untuk pelanggan ---------- */

/** Yang dikirim ke browser: tanpa API key maupun token pembatalan. */
export type QrisView = {
  trxId: string;
  /** Nominal persis yang harus dibayar, termasuk kode unik. */
  amount: number;
  uniqueCode: number;
  /** PNG, supaya bisa disimpan lalu dipilih dari galeri aplikasi e-wallet/bank. */
  image: string;
  expiresAt: string;
};

/** QR yang hampir habis tidak ditawarkan lagi. */
const MIN_LEFT_MS = 60_000;

async function toView(trx: KipayTransaction): Promise<QrisView | null> {
  const expiresAt = kipayTimeToIso(trx.expires_at);
  if (!trx.qr_payload || !expiresAt) return null;
  const image = await QRCode.toDataURL(trx.qr_payload, { errorCorrectionLevel: "M", margin: 4, width: 720 });
  return { trxId: trx.trx_id, amount: trx.amount, uniqueCode: trx.amount - trx.requested_amount, image, expiresAt };
}

/** Transaksi KiPay yang pernah dibuat untuk pesanan ini, terbaru dulu (dicatat oleh openQris). */
async function openedTransactions(orderCode: string, limit: number): Promise<KipayTransaction[]> {
  const { data } = await createAdminClient()
    .from("payment_notifications")
    .select("raw")
    .eq("order_code", orderCode)
    .eq("status_code", KIPAY_QRIS_TYPE)
    .eq("transaction_status", "PENDING")
    .order("id", { ascending: false })
    .limit(limit);
  return (data ?? []).flatMap((row) => {
    const parsed = kipayTransactionSchema.safeParse(row.raw);
    return parsed.success ? [parsed.data] : [];
  });
}

/** QR yang masih berlaku untuk pesanan ini, supaya muat ulang halaman tidak membuat transaksi baru. */
export async function activeQris(orderCode: string, grossAmount: number, now = Date.now()): Promise<QrisView | null> {
  if (!isKipayQrisReady()) return null;
  const [trx] = await openedTransactions(orderCode, 1);
  if (!trx || trx.requested_amount !== grossAmount || !isKipayTrxId(trx.trx_id, true)) return null;
  const expiresAt = kipayTimeToIso(trx.expires_at);
  return expiresAt && Date.parse(expiresAt) - now > MIN_LEFT_MS ? toView(trx) : null;
}

/** Buat QRIS baru. Pemanggil wajib memastikan pesanan milik user, masih pending, dan nominalnya dari DB. */
export async function openQris(orderCode: string, grossAmount: number): Promise<{ ok: true; qris: QrisView } | { ok: false; error: string }> {
  const failed = { ok: false, error: "QRIS belum bisa dibuka. Coba lagi, atau pilih metode lain." } as const;
  if (!isKipayQrisReady()) return failed;
  const res = await createKipayTransaction(orderCode, grossAmount);
  if (!res.ok) {
    console.error("[kipay] gagal membuat QRIS", orderCode, res.error);
    return failed;
  }
  const { trx } = res;
  const qris = await toView(trx);
  if (!qris || trx.status !== "pending" || trx.note !== orderCode || trx.requested_amount !== grossAmount || trx.amount < grossAmount) {
    console.error("[kipay] jawaban tidak sesuai pesanan", orderCode);
    return failed;
  }
  // Wajib tercatat sebelum QR ditampilkan: dipakai untuk cek status bila webhook terlambat.
  const { error } = await createAdminClient().from("payment_notifications").insert({
    order_code: orderCode,
    transaction_id: trx.trx_id,
    transaction_status: "PENDING",
    status_code: KIPAY_QRIS_TYPE,
    gross_amount: String(trx.amount),
    signature_valid: true,
    amount_valid: true,
    raw: trx as unknown as Json,
  });
  if (error) {
    console.error("[kipay] gagal mencatat QRIS", error.message);
    return failed;
  }
  return { ok: true, qris };
}

/** Cadangan bila webhook terlambat: tanyakan QR terakhir pesanan ini. true = ada yang lunas. */
export async function reconcileKipay(orderCode: string): Promise<boolean> {
  if (!isKipayQrisReady()) return false;
  // Dua terakhir: pelanggan bisa membayar QR lama tepat sebelum membuat yang baru.
  const opened = await openedTransactions(orderCode, 2);
  const results = await Promise.all(opened.map((t) => settleKipay(t.trx_id)));
  return results.some((r) => r.status === "paid");
}

/* ---------- Pelunasan ---------- */

export type SettleResult = { status: "paid" | "pending" | "ignored" | "error"; message: string };

/**
 * Lunasi pesanan dari satu transaksi KiPay. Data dari webhook/browser tidak dipercaya:
 * transaksi dibaca ulang dari KiPay, lalu modenya harus sesuai, lunas, dan nominalnya sama.
 * Sandbox hanya untuk pesanan admin. apply_paid_order idempoten, jadi aman dipanggil berulang.
 */
export async function settleKipay(trxId: string): Promise<SettleResult> {
  const res = await fetchKipayTransaction(trxId);
  if (!res.ok) return { status: res.notFound ? "ignored" : "error", message: res.error };
  const { trx } = res;
  if (trx.trx_id !== trxId) return { status: "ignored", message: "Nomor transaksi tidak cocok." };
  if (trx.status === "pending") return { status: "pending", message: "Belum dibayar." };
  if (trx.status !== "paid") return { status: "ignored", message: `Transaksi berstatus ${trx.status}.` };

  const db = createAdminClient();
  const { data: order, error: orderErr } = await db.from("orders").select("order_code, user_id, gross_amount").eq("order_code", trx.note ?? "").maybeSingle();
  if (orderErr) return { status: "error", message: "Gagal membaca pesanan." };
  if (!order) {
    console.error("[kipay] lunas untuk pesanan tidak dikenal", trx.trx_id);
    return { status: "ignored", message: "Pesanan tidak dikenal." };
  }

  const sandbox = trx.mode !== "production";
  if (sandbox) {
    const { data: owner, error: ownerErr } = await db.from("profiles").select("role").eq("id", order.user_id).maybeSingle();
    if (ownerErr) return { status: "error", message: "Gagal membaca pemilik pesanan." };
    if (owner?.role !== "admin") {
      console.error("[kipay] transaksi Sandbox untuk pesanan non-admin ditolak", order.order_code);
      return { status: "ignored", message: "Sandbox hanya untuk pesanan admin." };
    }
  }
  const paymentType = sandbox ? KIPAY_SANDBOX_TYPE : KIPAY_QRIS_TYPE;

  const amountValid = trx.requested_amount === order.gross_amount && trx.amount >= trx.requested_amount;
  const { error: logErr } = await db.from("payment_notifications").upsert(
    {
      order_code: order.order_code,
      transaction_id: trx.trx_id,
      transaction_status: "SUCCESS",
      fraud_status: null,
      status_code: paymentType,
      gross_amount: String(trx.amount),
      signature_valid: true,
      amount_valid: amountValid,
      raw: trx as unknown as Json,
      processed_at: amountValid ? new Date().toISOString() : null,
    },
    { onConflict: "order_code,transaction_id,transaction_status", ignoreDuplicates: true },
  );
  if (logErr) return { status: "error", message: "Gagal menyimpan catatan pembayaran." };
  if (!amountValid) {
    console.error("[kipay] nominal tidak cocok", order.order_code, trx.trx_id);
    return { status: "ignored", message: "Nominal tidak cocok dengan pesanan." };
  }

  const paidAt = kipayTimeToIso(trx.matched_at);
  const { error } = await db.rpc("apply_paid_order", {
    p_order_code: order.order_code,
    p_transaction_id: trx.trx_id,
    p_payment_type: paymentType,
    ...(paidAt ? { p_paid_at: paidAt } : {}),
  });
  if (error) {
    console.error("[kipay] apply_paid_order gagal", error.message);
    return { status: "error", message: "Gagal menandai pesanan lunas." };
  }
  return { status: "paid", message: sandbox ? "Pembayaran uji diterima." : "Pembayaran diterima." };
}
