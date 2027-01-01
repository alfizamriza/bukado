import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/*
 * Bagian murni dari integrasi QRIS KiPay (khusus Sandbox). Dokumentasi: https://kipay.biz.id/docs
 */

/** Hanya transaksi Sandbox (awalan SBX) yang dikenal; transaksi Production berawalan QRIS. */
export const KIPAY_SANDBOX_TRX = /^SBX-[0-9]{8}-[A-Z0-9]{4,12}$/;

export const kipayTransactionSchema = z
  .object({
    trx_id: z.string().max(64),
    mode: z.string().max(20),
    requested_amount: z.number().int().positive(),
    /** Nominal yang dibayar: requested_amount + kode unik (+ biaya bila ditanggung pembeli). */
    amount: z.number().int().positive(),
    status: z.string().max(20),
    provider: z.string().max(40).nullish(),
    /** Diisi kode pesanan saat transaksi dibuat. */
    note: z.string().max(200).nullish(),
    qr_payload: z.string().min(1).max(1000).nullish(),
  })
  .loose();

export type KipayTransaction = z.infer<typeof kipayTransactionSchema>;

export const isSandboxTransaction = (t: Pick<KipayTransaction, "trx_id" | "mode">) => t.mode === "sandbox" && KIPAY_SANDBOX_TRX.test(t.trx_id);

/** Selisih waktu maksimum header webhook, untuk menolak pengiriman ulang oleh pihak lain. */
const MAX_SKEW_MS = 5 * 60_000;

export type KipayWebhookHeaders = { timestamp: string | null; deliveryId: string | null; signature: string | null };

/** sha256=<hex HMAC-SHA256("{timestamp}.{deliveryId}.{rawBody}", secret)>, dibandingkan waktu-konstan. */
export function verifyKipaySignature(h: KipayWebhookHeaders, rawBody: string, secret: string, now = Date.now()): boolean {
  if (!secret || !h.timestamp || !h.deliveryId || !h.signature) return false;
  const sentAt = Date.parse(h.timestamp);
  if (Number.isNaN(sentAt) || Math.abs(now - sentAt) > MAX_SKEW_MS) return false;
  const expected = Buffer.from(`sha256=${createHmac("sha256", secret).update(`${h.timestamp}.${h.deliveryId}.${rawBody}`).digest("hex")}`);
  const given = Buffer.from(h.signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
