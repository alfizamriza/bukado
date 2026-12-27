/**
 * Konfigurasi brand Bukado — SATU-SATUNYA tempat untuk nama, tagline, logo,
 * warna, font, dan domain. Ubah di sini, seluruh aplikasi ikut berubah.
 *
 * - Warna diinjeksikan sebagai CSS variable di <html> (lihat src/app/layout.tsx)
 *   lalu dipetakan ke token Tailwind di src/app/globals.css.
 * - Font: `next/font` mewajibkan import statis. Nama font dicatat di sini;
 *   saat menggantinya, sesuaikan juga dua import di src/lib/fonts.ts.
 * - Domain produksi diambil dari env NEXT_PUBLIC_SITE_URL bila ada.
 */
export const brand = {
  name: "Bukado",
  tagline: "Scan, buka, senyum.",
  description:
    "Undangan digital, kartu ucapan, dan hadiah digital yang siap dibagikan lewat link dan QR.",
  /** Domain tampilan untuk link publik, mis. "bukado.id/nama-kamu". */
  domain: "kadolink.vercel.app",
  /**
   * Kontak usaha yang tampil di halaman Kontak, FAQ, dan kebijakan. Harus sama dengan data
   * yang terdaftar di payment gateway (lokasi usaha & nomor telepon).
   */
  contact: {
    /** Nomor tampilan. */
    phone: "0899-2001-252",
    /** Nomor format internasional tanpa "+", untuk tautan wa.me dan tel:. */
    phoneIntl: "628992001252",
    city: "Banda Aceh",
    province: "Aceh",
    country: "Indonesia",
    /** Jam layanan (WIB). */
    hours: "Senin–Sabtu, 09.00–21.00 WIB",
  },
  locale: "id-ID",
  currency: "IDR",
  timeZone: "Asia/Jakarta",
  logo: {
    /** Ikon kotak kado + pita (juga dipakai sebagai favicon: src/app/icon.svg). */
    icon: "/brand/logo.svg",
  },
  /** Palet Opsi B — Lavender Kado. */
  colors: {
    primary: "#6D3FD6",
    "primary-600": "#5A2FC0",
    "primary-800": "#3B2397",
    "primary-900": "#2A1873",
    accent: "#FF5FA2",
    "accent-600": "#E8448A",
    sun: "#FFB547",
    "sun-600": "#F29A1F",
    bg: "#FBF7FF",
    lavender: "#E2D7FF",
    ink: "#1E1833",
    muted: "#5C5478",
  },
  fonts: {
    heading: "Bricolage Grotesque",
    body: "DM Sans",
  },
  support: {
    email: "halo@bukado.id",
  },
} as const;

export type BrandColor = keyof typeof brand.colors;

/** URL dasar situs (tanpa garis miring di akhir). */
export function siteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  const url = fromEnv && fromEnv.length > 0 ? fromEnv : `https://${brand.domain}`;
  return url.replace(/\/+$/, "");
}
