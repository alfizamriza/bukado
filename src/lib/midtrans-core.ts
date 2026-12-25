import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/*
 * Logika Midtrans yang murni (tanpa jaringan/DB) — diuji unit.
 * Referensi: https://docs.midtrans.com/docs/https-notification-webhooks
 */

/** Payload notifikasi HTTP(S) Midtrans; field lain dibiarkan (disimpan mentah untuk audit). */
export const notificationSchema = z
  .object({
    order_id: z.string().min(1).max(64),
    status_code: z.string().min(1).max(8),
    gross_amount: z.string().min(1).max(32),
    signature_key: z.string().regex(/^[a-f0-9]{128}$/i),
    transaction_status: z.string().min(1).max(32),
    transaction_id: z.string().min(1).max(64),
    fraud_status: z.string().max(32).optional(),
    payment_type: z.string().max(64).optional(),
    settlement_time: z.string().max(40).optional(),
    transaction_time: z.string().max(40).optional(),
  })
  .loose();

export type MidtransNotification = z.infer<typeof notificationSchema>;

/** SHA512(order_id + status_code + gross_amount + ServerKey), hex. */
export function midtransSignature(orderId: string, statusCode: string, grossAmount: string, serverKey: string): string {
  return createHash("sha512").update(orderId + statusCode + grossAmount + serverKey).digest("hex");
}

/** Bandingkan signature dengan waktu konstan. */
export function verifySignature(n: Pick<MidtransNotification, "order_id" | "status_code" | "gross_amount" | "signature_key">, serverKey: string): boolean {
  const expected = Buffer.from(midtransSignature(n.order_id, n.status_code, n.gross_amount, serverKey), "hex");
  const given = Buffer.from(n.signature_key, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** "48000.00" → 48000. Menolak format aneh dan nilai pecahan rupiah. */
export function parseGrossAmount(gross: string): number | null {
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(gross)) return null;
  const value = Number(gross);
  return Number.isInteger(value) ? value : null;
}

export type NotificationAction = "paid" | "pending" | "expired" | "cancelled" | "failed" | "ignore";

/**
 * Terjemahkan status transaksi Midtrans ke aksi untuk order.
 * Lunas hanya untuk `settlement`, atau `capture` (kartu) dengan fraud_status `accept`.
 */
export function decideAction(transactionStatus: string, fraudStatus?: string): NotificationAction {
  switch (transactionStatus) {
    case "settlement":
      return "paid";
    case "capture":
      return fraudStatus === "accept" ? "paid" : fraudStatus === "deny" ? "failed" : "pending";
    case "pending":
      return "pending";
    case "expire":
      return "expired";
    case "cancel":
      return "cancelled";
    case "deny":
    case "failure":
      return "failed";
    default:
      // refund, partial_refund, chargeback, authorize: ditangani manual oleh admin.
      return "ignore";
  }
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // tanpa 0/O/1/I

/** Kode order unik untuk Midtrans, mis. BKD-20261225-7K3QX9MZ (tanggal WIB). */
export function generateOrderCode(now = new Date()): string {
  const wib = new Date(now.getTime() + 7 * 3600_000).toISOString().slice(0, 10).replace(/-/g, "");
  let suffix = "";
  for (let i = 0; i < 8; i++) suffix += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `BKD-${wib}-${suffix}`;
}
