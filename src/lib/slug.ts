/*
 * Slug link hadiah: bukado.app/<slug>. Murni (klien & server).
 * Format sama dengan CHECK di database: huruf kecil, angka, tanda hubung tunggal.
 */

export const SLUG_MIN = 3;
export const SLUG_MAX = 40;
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Slug yang tidak boleh dipakai: semua route & folder tingkat atas aplikasi
 * (termasuk yang direncanakan) serta kata yang bisa menyesatkan.
 */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  // route aplikasi
  "admin", "api", "auth", "bantuan", "bayar", "beli", "brand", "daftar", "dashboard", "demo", "editor",
  "harga", "icon", "katalog", "keluar", "lupa-sandi", "masuk", "atur-sandi", "pratinjau", "privasi",
  "syarat", "faq", "refund", "kontak", "template", "templates", "static", "public", "assets", "images", "img", "favicon",
  "robots", "sitemap", "manifest", "next", "vercel", "supabase",
  // menyesatkan / umum
  "bukado", "kadolink", "official", "resmi", "support", "help", "login", "logout", "register", "signup",
  "signin", "account", "akun", "settings", "pengaturan", "billing", "payment", "pembayaran", "midtrans", "doku",
  "www", "mail", "email", "root", "system", "null", "undefined", "test",
]);

export type SlugCheck = { ok: true; slug: string } | { ok: false; error: string };

/** Ubah teks bebas menjadi kandidat slug ("Raka & Nadia!" → "raka-nadia"). */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, "");
}

export function validateSlug(raw: string): SlugCheck {
  const slug = raw.trim().toLowerCase();
  if (slug.length < SLUG_MIN) return { ok: false, error: `Link minimal ${SLUG_MIN} karakter.` };
  if (slug.length > SLUG_MAX) return { ok: false, error: `Link maksimal ${SLUG_MAX} karakter.` };
  if (!SLUG_RE.test(slug)) return { ok: false, error: "Gunakan huruf kecil, angka, dan tanda hubung (-) saja." };
  if (RESERVED_SLUGS.has(slug)) return { ok: false, error: "Link ini tidak bisa dipakai. Coba yang lain." };
  return { ok: true, slug };
}
