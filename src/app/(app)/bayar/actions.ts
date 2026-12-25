"use server";

import { createClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/supabase/database.types";
import { isOrderExpired } from "@/lib/payments/order-status";
import { reconcileOrder } from "@/lib/payments/reconcile";

export type OrderStatusView = { status: OrderStatus; expired: boolean } | null;

/**
 * Status order untuk polling halaman bayar. Dibaca dari DB dengan sesi user
 * (RLS: hanya order miliknya). Status lunas diisi webhook Midtrans; bila order
 * masih pending, server sesekali menanyakan status ke Midtrans sebagai cadangan
 * (lihat reconcileOrder — verifikasi signature & nominal yang sama).
 */
export async function getOrderStatus(orderCode: string): Promise<OrderStatusView> {
  if (!/^BKD-[0-9]{8}-[A-Z0-9]{6,10}$/.test(orderCode)) return null;
  const supabase = await createClient();
  const read = () => supabase.from("orders").select("status, expires_at").eq("order_code", orderCode).maybeSingle();
  let { data } = await read();
  if (!data) return null;
  if (data.status === "pending" && (await reconcileOrder(orderCode))) ({ data } = await read());
  if (!data) return null;
  return { status: data.status, expired: isOrderExpired(data) };
}
