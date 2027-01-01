import "server-only";
import { isPaymentConfigured } from "@/lib/env.server";
import { fetchDokuStatus } from "./doku";
import { reconcileKipay } from "./kipay";
import { processDokuPayment } from "./webhook";

/** Jeda minimum antar-cek per order, supaya polling tidak membanjiri API DOKU dan KiPay. */
const MIN_INTERVAL_MS = 15_000;
const lastCheck = new Map<string, number>();

/**
 * Cadangan bila notifikasi DOKU terlambat/tidak sampai: tanyakan status ke
 * DOKU Check Status API dan proses jawabannya lewat jalur yang sama (nominal
 * harus sama persis, apply_paid_order idempoten). Datanya berasal dari request
 * bertanda tangan yang dikirim server ke api.doku.com lewat HTTPS, bukan dari
 * browser. QRIS KiPay dicek bersamaan (settleKipay). Pemanggil wajib memastikan order milik user & masih pending.
 */
export async function reconcileOrder(orderCode: string, now = Date.now()): Promise<boolean> {
  if (!isPaymentConfigured()) return false;
  const last = lastCheck.get(orderCode) ?? 0;
  if (now - last < MIN_INTERVAL_MS) return false;
  lastCheck.set(orderCode, now);
  if (lastCheck.size > 5_000) lastCheck.clear();

  const [kipay, doku] = await Promise.all([
    reconcileKipay(orderCode).catch((err) => {
      console.error("[reconcile] gagal memproses KiPay", orderCode, err);
      return false;
    }),
    reconcileDoku(orderCode),
  ]);
  return kipay || doku;
}

async function reconcileDoku(orderCode: string): Promise<boolean> {
  const payload = await fetchDokuStatus(orderCode);
  if (!payload) return false;
  const result = await processDokuPayment(payload, `status:${orderCode}`).catch((err) => {
    console.error("[reconcile] gagal memproses status", orderCode, err);
    return null;
  });
  return result !== null && result.status < 300;
}
