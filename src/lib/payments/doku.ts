import "server-only";
import { randomUUID } from "node:crypto";
import { dokuEnv } from "@/lib/env.server";
import { dokuSignature, dokuTimestamp } from "./doku-core";

/*
 * Klien DOKU Checkout (server-ke-server).
 * Referensi: https://developers.doku.com/accept-payments/doku-checkout/integration-guide/backend-integration
 */

/** Lama halaman bayar DOKU aktif sebelum kedaluwarsa. */
export const PAYMENT_WINDOW_HOURS = 24;

/** Path Notification URL kita — dipakai sebagai Request-Target saat memverifikasi notifikasi. */
export const DOKU_NOTIFICATION_PATH = "/api/doku/webhook";

const CHECKOUT_PATH = "/checkout/v1/payment";

function apiBase(): string {
  return dokuEnv().DOKU_IS_PRODUCTION ? "https://api.doku.com" : "https://api-sandbox.doku.com";
}

/** Header bertanda tangan untuk satu request ke DOKU. */
function signedHeaders(target: string, body?: string): Record<string, string> {
  const { DOKU_CLIENT_ID, DOKU_SECRET_KEY } = dokuEnv();
  const parts = { clientId: DOKU_CLIENT_ID, requestId: randomUUID(), timestamp: dokuTimestamp(), target };
  return {
    "Client-Id": parts.clientId,
    "Request-Id": parts.requestId,
    "Request-Timestamp": parts.timestamp,
    Signature: dokuSignature({ ...parts, body }, DOKU_SECRET_KEY),
  };
}

export type CheckoutRequest = {
  orderCode: string;
  grossAmount: number;
  itemName: string;
  customer: { name: string; email: string | null };
  /** Tujuan tombol "Kembali ke merchant" setelah bayar. */
  returnUrl: string;
};

export type CheckoutResult = { ok: true; tokenId: string; paymentUrl: string } | { ok: false; error: string };

/**
 * Buat sesi DOKU Checkout. Nominal sudah dihitung server; satu line item
 * dengan harga = total agar jumlahnya pasti sama dengan order.amount.
 */
export async function createCheckoutPayment(req: CheckoutRequest): Promise<CheckoutResult> {
  const body = JSON.stringify({
    order: {
      amount: req.grossAmount,
      invoice_number: req.orderCode,
      currency: "IDR",
      callback_url: req.returnUrl,
      callback_url_result: req.returnUrl,
      language: "ID",
      // Form tampil di iframe halaman bayar kita; halaman itu sendiri yang memantau status.
      auto_redirect: false,
      line_items: [{ id: req.orderCode, name: req.itemName.slice(0, 255), price: req.grossAmount, quantity: 1 }],
    },
    payment: { payment_due_date: PAYMENT_WINDOW_HOURS * 60 },
    customer: {
      // DOKU: nama hanya huruf (wajib untuk sebagian paylater); email opsional.
      name: req.customer.name.replace(/[^A-Za-z ]/g, " ").replace(/\s+/g, " ").trim().slice(0, 255) || "Pelanggan",
      ...(req.customer.email ? { email: req.customer.email.slice(0, 128) } : {}),
    },
  });

  try {
    const res = await fetch(apiBase() + CHECKOUT_PATH, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", ...signedHeaders(CHECKOUT_PATH, body) },
      body,
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as {
      response?: { payment?: { token_id?: string; url?: string } };
      error_messages?: string[];
      message?: string[];
    } | null;
    const payment = json?.response?.payment;
    if (!res.ok || !payment?.token_id || !payment.url) {
      console.error("[doku] gagal membuat checkout", res.status, json?.error_messages ?? json?.message);
      return { ok: false, error: "Gagal menghubungi DOKU. Coba lagi sebentar lagi." };
    }
    return { ok: true, tokenId: payment.token_id, paymentUrl: payment.url };
  } catch (err) {
    console.error("[doku] error jaringan", err);
    return { ok: false, error: "Gagal menghubungi DOKU. Periksa koneksi lalu coba lagi." };
  }
}

/**
 * Status order langsung dari DOKU Check Status API (server-ke-server, request
 * bertanda tangan). Body mentah bila ada transaksi; null bila belum ada/gagal.
 */
export async function fetchDokuStatus(orderCode: string): Promise<unknown | null> {
  const target = `/orders/v1/status/${encodeURIComponent(orderCode)}`;
  try {
    const res = await fetch(apiBase() + target, {
      headers: { Accept: "application/json", ...signedHeaders(target) },
      signal: AbortSignal.timeout(8_000),
      cache: "no-store",
    });
    // 404 = pelanggan belum memilih/menyelesaikan metode bayar.
    if (!res.ok) return null;
    return await res.json().catch(() => null);
  } catch (err) {
    console.error("[doku] gagal cek status", orderCode, err);
    return null;
  }
}
