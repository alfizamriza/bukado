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
  domain: "bukado-beta.vercel.app",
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
  /**
   * Palet Meja Kado: kertas surat dan tinta merah bata di atas meja arang.
   * Halaman publik memakai latar arang (primary-900), area akun memakai kertas (bg).
   */
  colors: {
    primary: "#CC4836",
    /** Merah lebih gelap untuk teks kecil di atas kertas (kontras AA). */
    "primary-600": "#A33322",
    "primary-800": "#2E2B29",
    /** Arang: latar halaman publik. */
    "primary-900": "#1E1E1E",
    accent: "#E8937E",
    "accent-600": "#A33322",
    /** Kertas kraft. */
    sun: "#D2B49C",
    "sun-600": "#A98468",
    /** Kertas surat. */
    bg: "#F0DEC8",
    /** Kertas terang untuk kartu dan polaroid. */
    paper: "#FBF5EC",
    /** Garis dan latar lembut di atas kertas (dulu ungu lavender, sekarang cokelat muda). */
    lavender: "#DFC7AC",
    ink: "#2A211C",
    muted: "#65554A",
  },
  fonts: {
    heading: "Instrument Serif",
    body: "Outfit",
    hand: "Patrick Hand",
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
