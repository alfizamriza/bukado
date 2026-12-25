import "server-only";
import { isMidtransConfigured } from "@/lib/env.server";
import { fetchTransactionStatus } from "@/lib/midtrans";
import { handleMidtransNotification } from "@/lib/payments/webhook";

/** Jeda minimum antar-cek per order, supaya polling tidak membanjiri API Midtrans. */
const MIN_INTERVAL_MS = 10_000;
const lastCheck = new Map<string, number>();

/**
 * Cadangan bila webhook terlambat/tidak sampai: tanyakan status ke Midtrans
 * dan proses jawabannya lewat jalur webhook yang sama (verifikasi signature
 * SHA512, nominal harus sama persis, apply_paid_order idempoten). Data berasal
 * dari API Midtrans yang diminta server, bukan dari browser.
 * Pemanggil wajib memastikan order milik user & masih pending.
 */
export async function reconcileOrder(orderCode: string, now = Date.now()): Promise<boolean> {
  if (!isMidtransConfigured()) return false;
  const last = lastCheck.get(orderCode) ?? 0;
  if (now - last < MIN_INTERVAL_MS) return false;
  lastCheck.set(orderCode, now);
  if (lastCheck.size > 5_000) lastCheck.clear();

  const payload = await fetchTransactionStatus(orderCode);
  if (!payload) return false;
  const result = await handleMidtransNotification(payload).catch((err) => {
    console.error("[reconcile] gagal memproses status", orderCode, err);
    return null;
  });
  return result !== null && result.status < 300;
}
