import "server-only";
import { applyPromo } from "@/lib/catalog";
import { normalizePromoCode, type CustomRules, type PricingPackage, type PricingPromo } from "@/lib/pricing";
import { createAdminClient } from "@/lib/supabase/admin";

export type CheckoutTemplate = {
  id: string;
  slug: string;
  name: string;
  componentKey: string;
  categoryName: string;
  pricePerDay: number;
  effectivePricePerDay: number;
  promoPercent: number;
  lifetimePrice: number | null;
  isFree: boolean;
  freeDays: number | null;
};

export type CheckoutData = { template: CheckoutTemplate; packages: PricingPackage[]; rules: CustomRules };

/**
 * Data harga untuk checkout, dibaca langsung dari DB (bukan cache katalog)
 * supaya harga yang ditagih selalu harga terbaru dari admin.
 */
export async function loadCheckout(slug: string): Promise<CheckoutData | null> {
  const db = createAdminClient();
  const { data: t } = await db
    .from("templates")
    .select("id, slug, name, component_key, price_per_day, lifetime_price, promo_percent, promo_until, is_visible, is_free, free_days, category_id")
    .eq("slug", slug)
    .maybeSingle();
  if (!t || !t.is_visible) return null;

  const [{ data: cat }, { data: pkgs, error: pkgErr }, { data: rules }] = await Promise.all([
    db.from("categories").select("name, is_active").eq("id", t.category_id).maybeSingle(),
    db.from("packages").select("id, name, duration_days, is_lifetime, discount_percent").eq("is_active", true).order("sort_order"),
    db.from("custom_duration_rules").select("is_active, min_days, max_days, discount_percent").eq("id", true).maybeSingle(),
  ]);
  if (!cat?.is_active) return null;
  if (pkgErr) throw new Error(`Gagal memuat paket: ${pkgErr.message}`);

  const promo = applyPromo(t.price_per_day, t.promo_percent, t.promo_until, Date.now());
  return {
    template: {
      id: t.id,
      slug: t.slug,
      name: t.name,
      componentKey: t.component_key,
      categoryName: cat.name,
      pricePerDay: t.price_per_day,
      effectivePricePerDay: promo.price,
      promoPercent: promo.percent,
      lifetimePrice: t.lifetime_price,
      isFree: t.is_free,
      freeDays: t.free_days,
    },
    packages: (pkgs ?? [])
      .filter((p) => !p.is_lifetime || t.lifetime_price !== null)
      .map((p) => ({ id: p.id, name: p.name, durationDays: p.duration_days, isLifetime: p.is_lifetime, discountPercent: p.discount_percent })),
    rules: rules
      ? { isActive: rules.is_active, minDays: rules.min_days, maxDays: rules.max_days, discountPercent: rules.discount_percent }
      : { isActive: true, minDays: 1, maxDays: null, discountPercent: 0 },
  };
}

export type PromoLookup = { ok: true; promo: PricingPromo } | { ok: false; error: string };

/**
 * Cek kode promo untuk user: aktif, dalam periode, kuota total & kuota per user.
 * Pesan error sengaja umum untuk kode yang tidak ada/nonaktif (agar kode tidak bisa ditebak-tebak).
 */
export async function lookupPromo(rawCode: string, userId: string): Promise<PromoLookup> {
  const code = normalizePromoCode(rawCode);
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return { ok: false, error: "Kode promo tidak valid." };

  const db = createAdminClient();
  const { data: p } = await db
    .from("promo_codes")
    .select("id, code, type, value, min_amount, max_uses, max_uses_per_user, used_count, valid_from, valid_until, is_active")
    .eq("code", code)
    .maybeSingle();
  const now = Date.now();
  if (!p || !p.is_active || (p.valid_from && Date.parse(p.valid_from) > now) || (p.valid_until && Date.parse(p.valid_until) <= now)) {
    return { ok: false, error: "Kode promo tidak valid atau sudah berakhir." };
  }
  if (p.max_uses !== null && p.used_count >= p.max_uses) return { ok: false, error: "Kuota kode promo ini sudah habis." };

  const { count } = await db.from("promo_redemptions").select("id", { count: "exact", head: true }).eq("promo_code_id", p.id).eq("user_id", userId);
  if ((count ?? 0) >= p.max_uses_per_user) return { ok: false, error: "Kamu sudah memakai kode promo ini." };

  return { ok: true, promo: { id: p.id, code: p.code, type: p.type, value: p.value, minAmount: p.min_amount } };
}
