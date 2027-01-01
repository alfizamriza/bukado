"use server";

import { getCurrentUser } from "@/lib/auth";
import { getOrigin } from "@/lib/origin";
import { createCheckoutPayment } from "@/lib/payments/doku";
import { activeQris, openQris, type QrisView } from "@/lib/payments/kipay";
import { channelsOf, isMethodId, type MethodId } from "@/lib/payments/methods";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/supabase/database.types";
import { isOrderExpired } from "@/lib/payments/order-status";
import { reconcileOrder } from "@/lib/payments/reconcile";

const ORDER_CODE = /^BKD-[0-9]{8}-[A-Z0-9]{6,10}$/;

export type OrderStatusView = { status: OrderStatus; expired: boolean } | null;

/**
 * Status order untuk polling halaman bayar. Dibaca dari DB dengan sesi user
 * (RLS: hanya order miliknya). Status lunas diisi notifikasi DOKU; bila order
 * masih pending, server sesekali menanyakan status ke DOKU sebagai cadangan
 * (lihat reconcileOrder — verifikasi nominal & jalur proses yang sama).
 */
export async function getOrderStatus(orderCode: string): Promise<OrderStatusView> {
  if (!ORDER_CODE.test(orderCode)) return null;
  const supabase = await createClient();
  const read = () => supabase.from("orders").select("status, expires_at").eq("order_code", orderCode).maybeSingle();
  let { data } = await read();
  if (!data) return null;
  if (data.status === "pending" && (await reconcileOrder(orderCode))) ({ data } = await read());
  if (!data) return null;
  return { status: data.status, expired: isOrderExpired(data) };
}

/** Yang dibuka setelah memilih metode: QR KiPay untuk QRIS, form DOKU untuk jenis lain. */
export type PaymentForm = { method: "qris"; qris: QrisView } | { method: Exclude<MethodId, "qris">; paymentUrl: string };

export type ChooseMethodResult = ({ ok: true } & PaymentForm) | { ok: false; error: string };

/** Batas ganti metode per pesanan, supaya tidak membanjiri API DOKU dan KiPay. */
const MAX_CHOICES = 10;
const choices = new Map<string, number>();

/**
 * Buka QRIS KiPay, atau form DOKU yang hanya berisi channel dari jenis pilihan pelanggan.
 * Nomor pesanan, nominal, dan batas waktunya tetap sama (dari DB, bukan browser),
 * jadi pembayaran dari form mana pun diproses ke pesanan yang sama.
 */
export async function chooseMethod(orderCode: string, method: string): Promise<ChooseMethodResult> {
  if (typeof orderCode !== "string" || !ORDER_CODE.test(orderCode) || !isMethodId(method)) return { ok: false, error: "Pilihan tidak valid." };
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };

  // Pelanggan yang baru saja membayar lewat metode sebelumnya jangan ditagih lagi.
  await reconcileOrder(orderCode);

  const db = createAdminClient();
  const { data: order } = await db
    .from("orders")
    .select("id, status, gross_amount, package_name, expires_at, project_id")
    .eq("order_code", orderCode)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!order) return { ok: false, error: "Pesanan tidak ditemukan." };
  const dueMinutes = Math.floor((Date.parse(order.expires_at) - Date.now()) / 60_000);
  if (order.status !== "pending" || dueMinutes < 1) return { ok: false, error: "Pesanan ini tidak lagi menunggu pembayaran." };

  // QR yang masih berlaku dipakai lagi, supaya nominal dan kode uniknya tidak berubah-ubah.
  const current = method === "qris" ? await activeQris(orderCode, order.gross_amount) : null;
  if (current) {
    await rememberMethod(db, order.id, "qris");
    return { ok: true, method: "qris", qris: current };
  }

  const used = choices.get(orderCode) ?? 0;
  if (used >= MAX_CHOICES) return { ok: false, error: "Metode sudah terlalu sering diganti. Coba lagi nanti." };
  if (choices.size > 5_000) choices.clear();
  choices.set(orderCode, used + 1);

  if (method === "qris") {
    const opened = await openQris(orderCode, order.gross_amount);
    if (!opened.ok) return opened;
    await rememberMethod(db, order.id, "qris");
    return { ok: true, method, qris: opened.qris };
  }

  const { data: project } = await db.from("projects").select("template_id").eq("id", order.project_id).maybeSingle();
  const { data: template } = project ? await db.from("templates").select("name").eq("id", project.template_id).maybeSingle() : { data: null };
  const checkout = await createCheckoutPayment({
    orderCode,
    grossAmount: order.gross_amount,
    itemName: `${template?.name ?? "Kado digital"} - ${order.package_name}`,
    customer: { name: user.fullName || user.email?.split("@")[0] || "Pelanggan", email: user.email },
    returnUrl: `${await getOrigin()}/api/bayar/kembali/${orderCode}`,
    dueMinutes,
    channels: channelsOf(method),
  });
  if (!checkout.ok) return checkout;

  await db.from("orders").update({ snap_token: checkout.tokenId, snap_redirect_url: checkout.paymentUrl }).eq("id", order.id);
  await rememberMethod(db, order.id, method);
  return { ok: true, method, paymentUrl: checkout.paymentUrl };
}

/** Terpisah: pembayaran tetap terbuka walau kolom ini belum ada (migrasi 15). */
async function rememberMethod(db: ReturnType<typeof createAdminClient>, orderId: string, method: MethodId) {
  const { error } = await db.from("orders").update({ payment_method: method }).eq("id", orderId);
  if (error) console.error("[bayar] gagal mencatat metode", error.message);
}
