import "server-only";
import { midtransEnv } from "@/lib/env.server";

/** Lama waktu bayar di Snap sebelum transaksi kedaluwarsa. */
export const PAYMENT_WINDOW_HOURS = 24;

export function midtransUrls() {
  const prod = midtransEnv().MIDTRANS_IS_PRODUCTION;
  return {
    snapApi: prod ? "https://app.midtrans.com/snap/v1/transactions" : "https://app.sandbox.midtrans.com/snap/v1/transactions",
    snapJs: prod ? "https://app.midtrans.com/snap/snap.js" : "https://app.sandbox.midtrans.com/snap/snap.js",
    coreApi: prod ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com",
  };
}

export type SnapRequest = {
  orderCode: string;
  grossAmount: number;
  itemName: string;
  customer: { firstName: string; email: string | null };
  finishUrl: string;
};

export type SnapResult = { ok: true; token: string; redirectUrl: string } | { ok: false; error: string };

/** Minta token Snap. Nominal sudah dihitung server; item tunggal agar jumlahnya pasti sama dengan gross_amount. */
export async function createSnapTransaction(req: SnapRequest): Promise<SnapResult> {
  const { MIDTRANS_SERVER_KEY } = midtransEnv();
  const body = {
    transaction_details: { order_id: req.orderCode, gross_amount: req.grossAmount },
    item_details: [{ id: req.orderCode, price: req.grossAmount, quantity: 1, name: req.itemName.slice(0, 50) }],
    customer_details: { first_name: req.customer.firstName.slice(0, 50), ...(req.customer.email ? { email: req.customer.email } : {}) },
    expiry: { unit: "hours", duration: PAYMENT_WINDOW_HOURS },
    callbacks: { finish: req.finishUrl },
  };
  try {
    const res = await fetch(midtransUrls().snapApi, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString("base64")}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as { token?: string; redirect_url?: string; error_messages?: string[] } | null;
    if (!res.ok || !json?.token || !json.redirect_url) {
      console.error("[midtrans] gagal membuat transaksi Snap", res.status, json?.error_messages);
      return { ok: false, error: "Gagal menghubungi Midtrans. Coba lagi sebentar lagi." };
    }
    return { ok: true, token: json.token, redirectUrl: json.redirect_url };
  } catch (err) {
    console.error("[midtrans] error jaringan", err);
    return { ok: false, error: "Gagal menghubungi Midtrans. Periksa koneksi lalu coba lagi." };
  }
}

/**
 * Status transaksi langsung dari Midtrans (server-ke-server, Basic auth server key).
 * Mengembalikan body mentah bila transaksi ada; null bila belum ada/gagal.
 * Body tetap divalidasi oleh handleMidtransNotification (signature + nominal).
 */
export async function fetchTransactionStatus(orderCode: string): Promise<unknown | null> {
  const { MIDTRANS_SERVER_KEY } = midtransEnv();
  try {
    const res = await fetch(`${midtransUrls().coreApi}/v2/${encodeURIComponent(orderCode)}/status`, {
      headers: { Accept: "application/json", Authorization: `Basic ${Buffer.from(`${MIDTRANS_SERVER_KEY}:`).toString("base64")}` },
      signal: AbortSignal.timeout(8_000),
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as { status_code?: string; signature_key?: string } | null;
    // 404 = user belum memilih metode bayar di Snap; tanpa signature = bukan data transaksi.
    if (!res.ok || !json || json.status_code === "404" || !json.signature_key) return null;
    return json;
  } catch (err) {
    console.error("[midtrans] gagal cek status", orderCode, err);
    return null;
  }
}
