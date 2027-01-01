import "server-only";
import { dokuEnv } from "@/lib/env.server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { DOKU_NOTIFICATION_PATH } from "./doku";
import { decideDokuAction, dokuTimeToIso, notificationSchema, parseDokuAmount, verifyDokuSignature } from "./doku-core";

export type WebhookResult = { status: number; body: { ok: boolean; message: string } };

const reply = (status: number, message: string, ok = status < 300): WebhookResult => ({ status, body: { ok, message } });

export type NotificationRequest = {
  clientId: string | null;
  requestId: string | null;
  timestamp: string | null;
  signature: string | null;
  rawBody: string;
};

/**
 * Notifikasi HTTP DOKU (jalur utama penanda lunas). Urutan:
 *   1. Client-Id harus milik kita; signature HMAC-SHA256 atas header + digest
 *      body mentah diverifikasi waktu-konstan — gagal → 401, tidak disimpan
 *   2. lanjut ke processDokuPayment (nominal, log idempoten, apply_paid_order)
 */
export async function handleDokuNotification(req: NotificationRequest): Promise<WebhookResult> {
  const { DOKU_CLIENT_ID, DOKU_SECRET_KEY } = dokuEnv();
  if (!req.clientId || !req.requestId || !req.timestamp || !req.signature) return reply(400, "Header notifikasi tidak lengkap");
  if (req.clientId !== DOKU_CLIENT_ID) return reply(401, "Client-Id tidak dikenal");

  const valid = verifyDokuSignature(
    { clientId: req.clientId, requestId: req.requestId, timestamp: req.timestamp, target: DOKU_NOTIFICATION_PATH, signature: req.signature, rawBody: req.rawBody },
    DOKU_SECRET_KEY,
  );
  if (!valid) {
    console.warn("[webhook] signature DOKU tidak valid", req.requestId);
    return reply(401, "Signature tidak valid");
  }

  let payload: unknown;
  try {
    payload = JSON.parse(req.rawBody);
  } catch {
    return reply(400, "JSON tidak valid");
  }
  return processDokuPayment(payload, req.requestId);
}

/**
 * Proses data transaksi DOKU yang SUDAH terautentikasi — dari notifikasi
 * bertanda tangan, atau dari Check Status API yang diminta server sendiri
 * (reconcileOrder). Urutan:
 *   1. validasi bentuk payload
 *   2. order harus ada; nominal harus sama persis dengan order
 *   3. simpan log (unique key menolak duplikat persis)
 *   4. SUCCESS → apply_paid_order() (idempoten); EXPIRED/TIMEOUT → tandai order
 * Balas 2xx untuk data valid agar DOKU berhenti mengirim ulang; 5xx bila DB
 * gagal agar DOKU mencoba lagi.
 */
export async function processDokuPayment(payload: unknown, reference: string): Promise<WebhookResult> {
  const parsed = notificationSchema.safeParse(payload);
  if (!parsed.success) return reply(400, "Payload tidak valid");
  const n = parsed.data;
  const orderCode = n.order.invoice_number;
  const txStatus = n.transaction.status.toUpperCase();
  // ID transaksi stabil lintas notifikasi ulang: Request-Id saat checkout dibuat.
  const transactionId = (n.transaction.original_request_id || reference).slice(0, 128);
  const channel = n.channel?.id ?? n.service?.id ?? "unknown";

  const db = createAdminClient();
  const { data: order, error: orderErr } = await db.from("orders").select("id, order_code, gross_amount, status").eq("order_code", orderCode).maybeSingle();
  if (orderErr) {
    console.error("[webhook] gagal membaca order", orderErr.message);
    return reply(500, "Gagal membaca order");
  }
  // Order tak dikenal (mis. simulator / invoice lain): akui agar tidak diulang.
  if (!order) return reply(200, "Order tidak dikenal, diabaikan");

  const amount = parseDokuAmount(n.order.amount);
  const amountValid = amount !== null && amount === order.gross_amount;

  const { data: logRow, error: logErr } = await db
    .from("payment_notifications")
    .upsert(
      {
        order_code: orderCode,
        transaction_id: transactionId,
        transaction_status: txStatus,
        fraud_status: null,
        status_code: channel.slice(0, 64),
        gross_amount: String(n.order.amount),
        signature_valid: true,
        amount_valid: amountValid,
        raw: n as unknown as Json,
      },
      { onConflict: "order_code,transaction_id,transaction_status", ignoreDuplicates: true },
    )
    .select("id")
    .maybeSingle();
  if (logErr) {
    console.error("[webhook] gagal menyimpan log", logErr.message);
    return reply(500, "Gagal menyimpan notifikasi");
  }

  if (!amountValid) {
    console.error("[webhook] nominal tidak cocok", orderCode, n.order.amount, order.gross_amount);
    return reply(200, "Nominal tidak cocok, tidak diproses");
  }

  const action = decideDokuAction(txStatus);

  if (action === "paid") {
    const paidAt = dokuTimeToIso(n.transaction.date);
    const { error } = await db.rpc("apply_paid_order", {
      p_order_code: orderCode,
      p_transaction_id: transactionId,
      p_payment_type: channel,
      ...(paidAt ? { p_paid_at: paidAt } : {}),
    });
    if (error) {
      console.error("[webhook] apply_paid_order gagal", error.message);
      return reply(500, "Gagal memproses pembayaran");
    }
  } else if (action === "expired") {
    // Hanya order yang masih pending; order lunas tidak pernah diturunkan statusnya di sini.
    // Satu percobaan bisa habis waktu (mis. OVO) padahal pelanggan masih boleh membayar
    // dengan metode lain, jadi pesanan baru ditutup setelah batas waktunya sendiri lewat.
    const { error } = await db
      .from("orders")
      .update({ status: "expired", midtrans_transaction_id: transactionId })
      .eq("id", order.id)
      .eq("status", "pending")
      .lte("expires_at", new Date(Date.now() + 60_000).toISOString());
    if (error) return reply(500, "Gagal memperbarui order");
  }

  if (logRow) await db.from("payment_notifications").update({ processed_at: new Date().toISOString() }).eq("id", logRow.id);

  return reply(200, `OK (${action})`);
}
