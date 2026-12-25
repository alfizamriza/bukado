import type { OrderStatus } from "@/lib/supabase/database.types";

/**
 * Order pending yang sudah lewat batas bayar dianggap kedaluwarsa
 * (webhook "expire" bisa datang terlambat). Dipanggil di server per request.
 */
export function isOrderExpired(order: { status: OrderStatus; expires_at: string }, nowMs: number = Date.now()): boolean {
  return order.status === "pending" && Date.parse(order.expires_at) <= nowMs;
}
