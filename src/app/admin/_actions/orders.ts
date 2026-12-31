"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { getAdminForAction, logAdmin, NOT_ADMIN, type AdminActionState } from "@/lib/admin/server";
import { paymentMethodLabel, paymentReminderEmail } from "@/lib/email/payment-reminder";
import { sendEmail } from "@/lib/email/send";
import { formatDateTimeWib, formatRupiah } from "@/lib/format";
import { getOrigin } from "@/lib/origin";
import { isOrderExpired } from "@/lib/payments/order-status";
import { reconcileOrder } from "@/lib/payments/reconcile";
import { REMINDER_ACTION, reminderWaitMs } from "@/lib/payments/reminder";
import { createAdminClient } from "@/lib/supabase/admin";

/** Pesanan yang emailnya sedang dikirim (mencegah kirim ganda dari dua tab). */
const sending = new Set<string>();

/** Kirim email pengingat untuk pesanan yang masih menunggu pembayaran. */
export async function sendPaymentReminder(_: AdminActionState, fd: FormData): Promise<AdminActionState> {
  const admin = await getAdminForAction();
  if (!admin) return NOT_ADMIN;
  const id = z.string().uuid().safeParse(fd.get("orderId"));
  if (!id.success) return { ok: false, error: "Data tidak valid." };
  if (sending.has(id.data)) return { ok: false, error: "Pengingat sedang dikirim." };
  sending.add(id.data);
  try {
    return await remind(admin.id, id.data);
  } finally {
    sending.delete(id.data);
  }
}

async function remind(adminId: string, orderId: string): Promise<AdminActionState> {
  const db = createAdminClient();
  const read = () =>
    db.from("orders").select("id, order_code, user_id, project_id, package_name, gross_amount, status, expires_at, snap_redirect_url").eq("id", orderId).maybeSingle();

  let { data: order } = await read();
  if (!order) return { ok: false, error: "Pesanan tidak ditemukan." };
  // Tanyakan DOKU dulu, supaya pelanggan yang baru saja membayar tidak ditagih lagi.
  if (order.status === "pending" && (await reconcileOrder(order.order_code))) ({ data: order } = await read());
  if (!order) return { ok: false, error: "Pesanan tidak ditemukan." };
  if (order.status !== "pending") {
    refresh();
    return { ok: false, error: "Pesanan ini tidak lagi menunggu pembayaran." };
  }
  if (isOrderExpired(order) || !order.snap_redirect_url) return { ok: false, error: "Batas pembayaran pesanan ini sudah lewat." };

  const [last, account, profile, project, notification] = await Promise.all([
    db.from("admin_audit_logs").select("created_at").eq("action", REMINDER_ACTION).eq("target_id", order.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    db.auth.admin.getUserById(order.user_id),
    db.from("profiles").select("full_name").eq("id", order.user_id).maybeSingle(),
    db.from("projects").select("template_id").eq("id", order.project_id).maybeSingle(),
    db.from("payment_notifications").select("status_code").eq("order_code", order.order_code).order("id", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (last.error) return { ok: false, error: "Gagal memeriksa pengingat sebelumnya. Coba lagi." };
  const wait = reminderWaitMs(last.data?.created_at, Date.now());
  if (wait > 0) return { ok: false, error: `Sudah diingatkan. Bisa dikirim lagi ${formatDateTimeWib(new Date(Date.now() + wait).toISOString())} WIB.` };

  const email = account.data.user?.email;
  if (!email) return { ok: false, error: "Pelanggan ini tidak punya alamat email." };
  const meta = account.data.user?.user_metadata ?? {};
  const name = profile.data?.full_name || (meta.full_name as string | undefined) || (meta.name as string | undefined) || null;
  const { data: template } = project.data ? await db.from("templates").select("name").eq("id", project.data.template_id).maybeSingle() : { data: null };

  const sent = await sendEmail(
    { name: name ?? "", address: email },
    paymentReminderEmail({
      customerName: name,
      orderCode: order.order_code,
      templateName: template?.name ?? "Kado digital",
      packageName: order.package_name,
      methodLabel: paymentMethodLabel(notification.data?.status_code),
      total: formatRupiah(order.gross_amount),
      expiresLabel: formatDateTimeWib(order.expires_at),
      siteUrl: await getOrigin(),
    }),
  );
  if (!sent.ok) return sent;

  await logAdmin(adminId, REMINDER_ACTION, "orders", order.id, { order_code: order.order_code });
  refresh();
  return { ok: true, message: `Pengingat dikirim ke ${email}.` };
}
