import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient, storagePublicUrl } from "@/lib/supabase/public";

export const CATALOG_TAG = "catalog";

export type CatalogCategory = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  templateCount: number;
};

export type CatalogTemplate = {
  id: string;
  slug: string;
  componentKey: string;
  name: string;
  tagline: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  pricePerDay: number;
  /** Harga per hari setelah diskon katalog (sama dengan pricePerDay bila tidak ada promo aktif). */
  effectivePricePerDay: number;
  promoPercent: number;
  lifetimePrice: number | null;
  /** Bisa dipakai tanpa bayar (diatur admin). */
  isFree: boolean;
  /** Masa aktif projek gratis; null = Selamanya. */
  freeDays: number | null;
  isFeatured: boolean;
  category: { slug: string; name: string };
};

export type Catalog = { categories: CatalogCategory[]; templates: CatalogTemplate[] };

/** Harga per hari setelah promo katalog. Dibulatkan ke rupiah terdekat. */
export function applyPromo(price: number, promoPercent: number, promoUntil: string | null, nowMs: number): { price: number; percent: number } {
  const active = promoPercent > 0 && (!promoUntil || Date.parse(promoUntil) > nowMs);
  return active ? { price: Math.round((price * (100 - promoPercent)) / 100), percent: promoPercent } : { price, percent: 0 };
}

/**
 * Seluruh katalog publik (kategori aktif + template tampil), di-cache bersama.
 * Diinvalidasi lewat tag "catalog" saat admin mengubah data (tahap 7).
 * Catatan: harga promo di sini hanya untuk tampilan; harga yang ditagih
 * selalu dihitung ulang di server saat membuat order.
 */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife({ stale: 300, revalidate: 600, expire: 86_400 });

  const supabase = createPublicClient();
  const [cats, tmpls] = await Promise.all([
    supabase.from("categories").select("id, slug, name, description").order("sort_order"),
    supabase
      .from("templates")
      .select(
        "id, slug, component_key, name, tagline, description, thumbnail_path, price_per_day, lifetime_price, promo_percent, promo_until, is_featured, is_free, free_days, category_id",
      )
      .order("sort_order"),
  ]);
  if (cats.error) throw new Error(`Gagal memuat kategori: ${cats.error.message}`);
  if (tmpls.error) throw new Error(`Gagal memuat template: ${tmpls.error.message}`);

  const now = Date.now();
  const categoryById = new Map(cats.data.map((c) => [c.id, c]));
  const templates: CatalogTemplate[] = tmpls.data.flatMap((t) => {
    const cat = categoryById.get(t.category_id);
    if (!cat) return [];
    const promo = applyPromo(t.price_per_day, t.promo_percent, t.promo_until, now);
    return [
      {
        id: t.id,
        slug: t.slug,
        componentKey: t.component_key,
        name: t.name,
        tagline: t.tagline,
        description: t.description,
        thumbnailUrl: t.thumbnail_path ? storagePublicUrl("template-thumbnails", t.thumbnail_path) : null,
        pricePerDay: t.price_per_day,
        effectivePricePerDay: promo.price,
        promoPercent: promo.percent,
        lifetimePrice: t.lifetime_price,
        isFree: t.is_free,
        freeDays: t.free_days,
        isFeatured: t.is_featured,
        category: { slug: cat.slug, name: cat.name },
      },
    ];
  });

  const categories: CatalogCategory[] = cats.data.map((c) => ({
    ...c,
    templateCount: templates.filter((t) => t.category.slug === c.slug).length,
  }));

  return { categories, templates };
}

/** Normalisasi untuk pencarian: huruf kecil, tanpa diakritik, spasi tunggal. */
export function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Filter katalog berdasarkan kategori dan kata kunci (semua kata harus cocok). */
export function filterTemplates(templates: CatalogTemplate[], opts: { category?: string; query?: string }): CatalogTemplate[] {
  const words = normalizeSearch(opts.query ?? "").split(" ").filter(Boolean);
  return templates.filter((t) => {
    if (opts.category && t.category.slug !== opts.category) return false;
    if (!words.length) return true;
    const haystack = normalizeSearch([t.name, t.tagline, t.description, t.category.name].filter(Boolean).join(" "));
    return words.every((w) => haystack.includes(w));
  });
}
