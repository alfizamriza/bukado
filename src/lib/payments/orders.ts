import "server-only";
import type { CurrentUser } from "@/lib/auth";
import { createCheckoutPayment, PAYMENT_WINDOW_HOURS } from "./doku";
import { generateOrderCode } from "./doku-core";
import { getOrigin } from "@/lib/origin";
import type { Quote } from "@/lib/pricing";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import { getTemplateDefinition } from "@/templates/registry";
import type { CheckoutTemplate } from "./checkout";

/** Batas order belum dibayar per user per jam (mencegah spam order/projek kosong). */
const MAX_PENDING_PER_HOUR = 5;

export type PlaceOrderResult = { ok: true; orderCode: string } | { ok: false; error: string };

/**
 * Buat order (dan projek baru bila `projectId` kosong), lalu buat sesi DOKU Checkout.
 * `quote` WAJIB hasil quotePrice() di server — nominal dari browser tidak pernah dipakai.
 */
export async function placeOrder(params: {
  user: CurrentUser;
  template: CheckoutTemplate;
  quote: Quote;
  /** Diisi untuk perpanjangan (projek milik user yang sudah ada). */
  projectId?: string;
}): Promise<PlaceOrderResult> {
  const { user, template, quote } = params;
  const db = createAdminClient();

  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await db.from("orders").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "pending").gte("created_at", since);
  if ((count ?? 0) >= MAX_PENDING_PER_HOUR) {
    return { ok: false, error: "Terlalu banyak pembayaran yang belum selesai. Selesaikan atau tunggu sebentar, lalu coba lagi." };
  }

  let projectId = params.projectId;
  let createdProject = false;
  if (projectId) {
    const { data: own } = await db.from("projects").select("id").eq("id", projectId).eq("user_id", user.id).eq("template_id", template.id).maybeSingle();
    if (!own) return { ok: false, error: "Projek tidak ditemukan." };
  } else {
    const def = getTemplateDefinition(template.componentKey);
    if (!def) return { ok: false, error: "Template belum tersedia." };
    const { data: project, error } = await db
      .from("projects")
      .insert({ user_id: user.id, template_id: template.id, title: template.name, draft_data: def.sample as unknown as Json })
      .select("id")
      .single();
    if (error || !project) {
      console.error("[order] gagal membuat projek", error?.message);
      return { ok: false, error: "Gagal membuat projek. Coba lagi." };
    }
    projectId = project.id;
    createdProject = true;
  }

  const orderCode = generateOrderCode();
  const { data: order, error: orderErr } = await db
    .from("orders")
    .insert({
      order_code: orderCode,
      user_id: user.id,
      project_id: projectId,
      kind: params.projectId ? "extend" : "new",
      package_id: quote.packageId,
      package_name: quote.packageName,
      is_lifetime: quote.isLifetime,
      days: quote.days,
      price_per_day: quote.pricePerDay,
      subtotal: quote.subtotal,
      package_discount: quote.packageDiscount,
      promo_discount: quote.promoDiscount,
      promo_code_id: quote.promo?.id ?? null,
      gross_amount: quote.total,
      expires_at: new Date(Date.now() + PAYMENT_WINDOW_HOURS * 3600_000).toISOString(),
    })
    .select("id")
    .single();

  const rollback = async () => {
    if (order) await db.from("orders").delete().eq("id", order.id);
    if (createdProject) await db.from("projects").delete().eq("id", projectId!);
  };

  if (orderErr || !order) {
    console.error("[order] gagal membuat order", orderErr?.message);
    await rollback();
    return { ok: false, error: "Gagal membuat pesanan. Coba lagi." };
  }

  const checkout = await createCheckoutPayment({
    orderCode,
    grossAmount: quote.total,
    itemName: `${template.name} - ${quote.packageName}`,
    customer: { name: user.fullName || user.email?.split("@")[0] || "Pelanggan", email: user.email },
    returnUrl: `${await getOrigin()}/api/bayar/kembali/${orderCode}`,
  });
  if (!checkout.ok) {
    await rollback();
    return { ok: false, error: checkout.error };
  }

  // Kolom snap_* dipakai ulang untuk DOKU: token_id & URL halaman bayar.
  await db.from("orders").update({ snap_token: checkout.tokenId, snap_redirect_url: checkout.paymentUrl }).eq("id", order.id);
  // Dicatat terpisah: pesanan tetap sah walau kolom ini belum ada (migrasi 15).
  const { error: channelErr } = await db.from("orders").update({ payment_channels: checkout.channels }).eq("id", order.id);
  if (channelErr) console.error("[order] gagal mencatat channel", channelErr.message);
  return { ok: true, orderCode };
}
