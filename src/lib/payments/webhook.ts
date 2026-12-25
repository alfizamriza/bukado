import "server-only";
import { midtransEnv } from "@/lib/env.server";
import { decideAction, notificationSchema, parseGrossAmount, verifySignature } from "@/lib/midtrans-core";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json, OrderStatus } from "@/lib/supabase/database.types";

export type WebhookResult = { status: number; body: { ok: boolean; message: string } };

const reply = (status: number, message: string, ok = status < 300): WebhookResult => ({ status, body: { ok, message } });

/**
 * Proses notifikasi Midtrans. Urutan:
 *   1. validasi bentuk payload
 *   2. verifikasi signature SHA512 (waktu-konstan) — gagal → 401, tidak disimpan
 *   3. order harus ada; nominal harus sama persis dengan order
 *   4. simpan log (unique key menolak duplikat persis)
 *   5. lunas → apply_paid_order() (idempoten); expire/cancel/deny → tandai order
 * Balas 2xx untuk notifikasi valid agar Midtrans berhenti mengirim ulang;
 * 5xx bila DB gagal agar Midtrans mencoba lagi.
 */
export async function handleMidtransNotification(payload: unknown): Promise<WebhookResult> {
  const parsed = notificationSchema.safeParse(payload);
  if (!parsed.success) return reply(400, "Payload tidak valid");
  const n = parsed.data;

  const { MIDTRANS_SERVER_KEY, MIDTRANS_SIGNATURE_KEY } = midtransEnv();
  const keys = MIDTRANS_SIGNATURE_KEY ? [MIDTRANS_SIGNATURE_KEY, MIDTRANS_SERVER_KEY] : [MIDTRANS_SERVER_KEY];
  if (!keys.some((key) => verifySignature(n, key))) {
    console.warn("[webhook] signature tidak valid", n.order_id);
    return reply(401, "Signature tidak valid");
  }

  const db = createAdminClient();
  const { data: order, error: orderErr } = await db
    .from("orders")
    .select("id, order_code, gross_amount, status")
    .eq("order_code", n.order_id)
    .maybeSingle();
  if (orderErr) {
    console.error("[webhook] gagal membaca order", orderErr.message);
    return reply(500, "Gagal membaca order");
  }
  // Order tak dikenal (mis. tombol "Test notification" di dashboard Midtrans): akui agar tidak diulang.
  if (!order) return reply(200, "Order tidak dikenal, diabaikan");

  const amount = parseGrossAmount(n.gross_amount);
  const amountValid = amount !== null && amount === order.gross_amount;

  const { data: logRow, error: logErr } = await db
    .from("payment_notifications")
    .upsert(
      {
        order_code: n.order_id,
        transaction_id: n.transaction_id,
        transaction_status: n.transaction_status,
        fraud_status: n.fraud_status ?? null,
        status_code: n.status_code,
        gross_amount: n.gross_amount,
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
    console.error("[webhook] nominal tidak cocok", n.order_id, n.gross_amount, order.gross_amount);
    return reply(200, "Nominal tidak cocok, tidak diproses");
  }

  const action = decideAction(n.transaction_status, n.fraud_status);

  if (action === "paid") {
    const paidAt = n.settlement_time ?? n.transaction_time;
    const { error } = await db.rpc("apply_paid_order", {
      p_order_code: n.order_id,
      p_transaction_id: n.transaction_id,
      p_payment_type: n.payment_type ?? "unknown",
      ...(paidAt ? { p_paid_at: midtransTimeToIso(paidAt) } : {}),
    });
    if (error) {
      console.error("[webhook] apply_paid_order gagal", error.message);
      return reply(500, "Gagal memproses pembayaran");
    }
  } else if (action === "expired" || action === "cancelled" || action === "failed") {
    const status: OrderStatus = action;
    // Hanya order yang masih pending; order lunas tidak pernah diturunkan statusnya di sini.
    const { error } = await db.from("orders").update({ status, midtrans_transaction_id: n.transaction_id }).eq("id", order.id).eq("status", "pending");
    if (error) return reply(500, "Gagal memperbarui order");
  }

  if (logRow) await db.from("payment_notifications").update({ processed_at: new Date().toISOString() }).eq("id", logRow.id);

  return reply(200, `OK (${action})`);
}

/** Waktu Midtrans "2026-12-25 19:30:00" (WIB) → ISO UTC. */
export function midtransTimeToIso(value: string): string {
  const m = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/.exec(value);
  if (!m) return new Date().toISOString();
  return new Date(`${m[1]}T${m[2]}+07:00`).toISOString();
}
