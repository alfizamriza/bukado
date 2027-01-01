import "server-only";
import { kipayEnv } from "@/lib/env.server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { isSandboxTransaction, KIPAY_SANDBOX_TRX, kipayTransactionSchema, type KipayTransaction } from "./kipay-core";

/*
 * Klien KiPay (server-ke-server), KHUSUS SANDBOX.
 *
 * Pembayaran Sandbox bisa disimulasikan tanpa uang oleh siapa pun yang punya API key.
 * Karena itu transaksi hanya boleh melunasi pesanan milik ADMIN (dicek di settleKipay),
 * dan transaksi Production selalu ditolak. Jangan melonggarkan keduanya.
 */

const API = "https://api.kipay.biz.id/api/pay";

/** Jenis pembayaran yang tercatat di pesanan, supaya mudah dibedakan dari penjualan asli. */
export const KIPAY_PAYMENT_TYPE = "KIPAY_SANDBOX";

type ApiResult = { ok: true; trx: KipayTransaction } | { ok: false; notFound: boolean; error: string };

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
    if (!isSandboxTransaction(parsed.data)) return fail("Project KiPay tidak dalam mode Sandbox. Integrasi ini hanya untuk Sandbox.");
    return { ok: true, trx: parsed.data };
  } catch (err) {
    console.error("[kipay] gagal dihubungi", err instanceof Error ? err.name : "error");
    return fail("KiPay tidak bisa dihubungi. Coba lagi.");
  }
}

export const createKipayTransaction = (orderCode: string, amount: number) => call("", { amount, note: orderCode });

export const fetchKipayTransaction = (trxId: string) =>
  KIPAY_SANDBOX_TRX.test(trxId) ? call(`/${trxId}`) : Promise.resolve<ApiResult>({ ok: false, notFound: true, error: "Nomor transaksi tidak valid." });

export const simulateKipayPayment = (trxId: string) =>
  KIPAY_SANDBOX_TRX.test(trxId) ? call(`/${trxId}/simulate`, { provider: "gopay" }) : Promise.resolve<ApiResult>({ ok: false, notFound: true, error: "Nomor transaksi tidak valid." });

export type SettleResult = { status: "paid" | "pending" | "ignored" | "error"; message: string };

/**
 * Lunasi pesanan dari satu transaksi KiPay. Data dari webhook/browser tidak dipercaya:
 * transaksi dibaca ulang dari KiPay, lalu harus Sandbox, lunas, nominalnya sama, dan
 * pesanannya milik admin. apply_paid_order idempoten, jadi aman dipanggil berulang.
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
  if (!order) return { status: "ignored", message: "Pesanan tidak dikenal." };

  const { data: owner, error: ownerErr } = await db.from("profiles").select("role").eq("id", order.user_id).maybeSingle();
  if (ownerErr) return { status: "error", message: "Gagal membaca pemilik pesanan." };
  if (owner?.role !== "admin") {
    console.error("[kipay] transaksi Sandbox untuk pesanan non-admin ditolak", order.order_code);
    return { status: "ignored", message: "Sandbox hanya untuk pesanan admin." };
  }

  const amountValid = trx.requested_amount === order.gross_amount && trx.amount >= trx.requested_amount;
  const { error: logErr } = await db.from("payment_notifications").upsert(
    {
      order_code: order.order_code,
      transaction_id: trx.trx_id,
      transaction_status: "SUCCESS",
      fraud_status: null,
      status_code: KIPAY_PAYMENT_TYPE,
      gross_amount: String(trx.amount),
      signature_valid: true,
      amount_valid: amountValid,
      raw: trx as unknown as Json,
      processed_at: amountValid ? new Date().toISOString() : null,
    },
    { onConflict: "order_code,transaction_id,transaction_status", ignoreDuplicates: true },
  );
  if (logErr) return { status: "error", message: "Gagal menyimpan catatan pembayaran." };
  if (!amountValid) return { status: "ignored", message: "Nominal tidak cocok dengan pesanan." };

  const { error } = await db.rpc("apply_paid_order", { p_order_code: order.order_code, p_transaction_id: trx.trx_id, p_payment_type: KIPAY_PAYMENT_TYPE });
  if (error) {
    console.error("[kipay] apply_paid_order gagal", error.message);
    return { status: "error", message: "Gagal menandai pesanan lunas." };
  }
  return { status: "paid", message: "Pembayaran uji diterima." };
}
