"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { isMidtransConfigured } from "@/lib/env.server";
import { loadCheckout, lookupPromo, type CheckoutData } from "@/lib/payments/checkout";
import { placeOrder } from "@/lib/payments/orders";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getTemplateDefinition } from "@/templates/registry";
import type { Json } from "@/lib/supabase/database.types";
import { quotePrice, type PricingPromo, type Selection } from "@/lib/pricing";

const selectionSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,60}$/),
  selection: z.string().regex(/^(custom|pkg:[0-9a-f-]{36})$/),
  days: z.coerce.number().int().optional(),
  promo: z.string().max(40).optional(),
  projectId: z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/).optional(),
});

function toSelection(data: CheckoutData, selection: string, days: number | undefined): Selection | null {
  if (selection === "custom") return days === undefined ? null : { type: "custom", days };
  const pkg = data.packages.find((p) => `pkg:${p.id}` === selection);
  return pkg ? { type: "package", pkg } : null;
}

export type PromoCheck = { ok: true; promo: PricingPromo; warning?: string } | { ok: false; error: string };

/** Cek kode promo untuk ringkasan harga. Harga final tetap dihitung ulang saat order dibuat. */
export async function checkPromo(input: { slug: string; code: string }): Promise<PromoCheck> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Silakan masuk dulu." };
  if (!input.code.trim()) return { ok: false, error: "Masukkan kode promo." };
  if (!(await loadCheckout(String(input.slug)))) return { ok: false, error: "Template tidak ditemukan." };
  return lookupPromo(String(input.code), user.id);
}

export type OrderFormState = { error?: string };

export async function createOrder(_prev: OrderFormState, formData: FormData): Promise<OrderFormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/masuk");

  const parsed = selectionSchema.safeParse({
    slug: formData.get("slug"),
    selection: formData.get("selection"),
    days: formData.get("days") || undefined,
    promo: (formData.get("promo") as string | null) || undefined,
    projectId: (formData.get("projectId") as string | null) || undefined,
  });
  if (!parsed.success) return { error: "Pilih paket terlebih dulu." };
  if (formData.get("agree") !== "on") return { error: "Centang \"Saya mengerti\" aturan masa aktif terlebih dulu." };
  if (!isMidtransConfigured()) return { error: "Pembayaran belum dikonfigurasi. Hubungi admin." };

  const data = await loadCheckout(parsed.data.slug);
  if (!data) return { error: "Template tidak ditemukan atau sedang tidak dijual." };
  // Template gratis dipakai lewat klaim gratis; pembayaran hanya untuk perpanjangan.
  if (data.template.isFree && !parsed.data.projectId) return { error: "Template ini gratis. Muat ulang halaman untuk memakainya." };

  const selection = toSelection(data, parsed.data.selection, parsed.data.days);
  if (!selection) return { error: "Paket tidak valid. Muat ulang halaman lalu pilih lagi." };

  let promo: PricingPromo | null = null;
  if (parsed.data.promo?.trim()) {
    const found = await lookupPromo(parsed.data.promo, user.id);
    if (!found.ok) return { error: found.error };
    promo = found.promo;
  }

  const result = quotePrice(data.template, selection, data.rules, promo);
  if (!result.ok) return { error: result.error };
  if (result.promoError) return { error: result.promoError };

  // Perpanjangan: projek milik user (RLS), bukan Selamanya, tidak dinonaktifkan.
  const projectId = parsed.data.projectId;
  if (projectId) {
    const supabase = await createClient();
    const { data: own } = await supabase.from("projects").select("user_id, is_lifetime, disabled_at").eq("id", projectId).maybeSingle();
    if (!own || own.user_id !== user.id) return { error: "Projek tidak ditemukan." };
    if (own.is_lifetime) return { error: "Projek ini sudah aktif selamanya." };
    if (own.disabled_at) return { error: "Projek ini dinonaktifkan oleh admin." };
  }

  const placed = await placeOrder({ user, template: data.template, quote: result.quote, projectId });
  if (!placed.ok) return { error: placed.error };

  redirect(`/bayar/${placed.orderCode}`);
}

export type ClaimState = { error: string } | null;

/**
 * Pakai template gratis: buat projek tanpa order, lalu buka editor.
 * Status gratis dicek ulang di DB (claim_free_template), bukan dari form.
 * Satu projek gratis per user per template (klaim ulang membuka projek lama).
 */
export async function claimFreeTemplate(_: ClaimState, formData: FormData): Promise<ClaimState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Sesi berakhir. Silakan masuk lagi." };
  const slug = z.string().regex(/^[a-z0-9-]{1,60}$/).safeParse(formData.get("slug"));
  if (!slug.success) return { error: "Template tidak valid." };
  const data = await loadCheckout(slug.data);
  if (!data || !data.template.isFree) return { error: "Template ini tidak gratis." };
  const def = getTemplateDefinition(data.template.componentKey);
  if (!def) return { error: "Template belum tersedia." };

  const { data: projectId, error } = await createAdminClient().rpc("claim_free_template", {
    p_user_id: user.id,
    p_template_id: data.template.id,
    p_title: data.template.name,
    p_draft: def.sample as unknown as Json,
  });
  if (error || !projectId) {
    if (error?.message.includes("not_free")) return { error: "Template ini tidak gratis lagi." };
    console.error("[gratis] gagal klaim", error?.message);
    return { error: "Gagal membuat projek. Coba lagi." };
  }
  redirect(`/editor/${projectId}`);
}
