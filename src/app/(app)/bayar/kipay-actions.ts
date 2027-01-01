"use server";

import { getCurrentUser } from "@/lib/auth";
import { kipayEnv } from "@/lib/env.server";
import { createKipayTransaction, fetchKipayTransaction, settleKipay, simulateKipayPayment } from "@/lib/payments/kipay";
import { isOrderExpired } from "@/lib/payments/order-status";
import { buildQrSvg, qrConfigSchema } from "@/lib/qr";
import { createClient } from "@/lib/supabase/server";

/* QRIS uji KiPay Sandbox: semua aksi di sini hanya untuk admin dan pesanan miliknya sendiri. */

export type KipayQr = { trxId: string; amount: number; qr: string };
export type KipayResult<T> = ({ ok: true } & T) | { ok: false; error: string };

async function ownPendingOrder(orderCode: string): Promise<KipayResult<{ code: string; amount: number }>> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { ok: false, error: "Hanya untuk admin." };
  if (kipayEnv()?.production) return { ok: false, error: "Panel uji hanya untuk mode Sandbox." };
  if (typeof orderCode !== "string" || !/^BKD-[0-9]{8}-[A-Z0-9]{6,10}$/.test(orderCode)) return { ok: false, error: "Pesanan tidak valid." };
  const supabase = await createClient();
  const { data } = await supabase.from("orders").select("status, expires_at, gross_amount").eq("order_code", orderCode).eq("user_id", user.id).maybeSingle();
  if (!data) return { ok: false, error: "Pesanan tidak ditemukan." };
  if (data.status !== "pending" || isOrderExpired(data)) return { ok: false, error: "Pesanan ini tidak lagi menunggu pembayaran." };
  return { ok: true, code: orderCode, amount: data.gross_amount };
}

/** Pastikan transaksi dari browser memang dibuat untuk pesanan ini. */
async function ownTransaction(orderCode: string, trxId: string): Promise<KipayResult<{ trxId: string }>> {
  const order = await ownPendingOrder(orderCode);
  if (!order.ok) return order;
  const res = await fetchKipayTransaction(String(trxId));
  if (!res.ok) return { ok: false, error: res.error };
  if (res.trx.note !== order.code) return { ok: false, error: "Transaksi bukan milik pesanan ini." };
  return { ok: true, trxId: res.trx.trx_id };
}

export async function createKipayQr(orderCode: string): Promise<KipayResult<KipayQr>> {
  const order = await ownPendingOrder(orderCode);
  if (!order.ok) return order;
  const res = await createKipayTransaction(order.code, order.amount);
  if (!res.ok) return { ok: false, error: res.error };
  if (!res.trx.qr_payload) return { ok: false, error: "KiPay tidak mengirim kode QR." };
  const svg = buildQrSvg(res.trx.qr_payload, qrConfigSchema.parse({ style: "square", fg: "#000000", frame: "none", logo: false }));
  return { ok: true, trxId: res.trx.trx_id, amount: res.trx.amount, qr: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}` };
}

/** Hanya mengubah status di KiPay; pelunasan pesanan menunggu webhook atau tombol cek status. */
export async function simulateKipay(orderCode: string, trxId: string): Promise<KipayResult<object>> {
  const own = await ownTransaction(orderCode, trxId);
  if (!own.ok) return own;
  const res = await simulateKipayPayment(own.trxId);
  return res.ok ? { ok: true } : { ok: false, error: res.error };
}

export async function checkKipay(orderCode: string, trxId: string): Promise<KipayResult<{ paid: boolean; message: string }>> {
  const own = await ownTransaction(orderCode, trxId);
  if (!own.ok) return own;
  const res = await settleKipay(own.trxId);
  return res.status === "error" ? { ok: false, error: res.message } : { ok: true, paid: res.status === "paid", message: res.message };
}
