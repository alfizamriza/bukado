import { Instrument_Serif, Outfit, Patrick_Hand, Playwrite_NZ_Guides } from "next/font/google";

/*
 * Font brand (lihat brand.fonts di bukado.config.ts).
 * next/font mewajibkan import statis, jadi saat mengganti font di
 * bukado.config.ts, ganti juga import di file ini.
 *
 * Judul: Instrument Serif. Tombol, menu, dan catatan: Patrick Hand (tulisan
 * tangan). Teks biasa, angka, dan label kecil tetap Outfit.
 */
const heading = Outfit({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-heading",
  display: "swap",
});

const body = Outfit({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-serif-display",
  display: "swap",
});

const hand = Patrick_Hand({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-patrick",
  display: "swap",
});

/** Font tulisan tangan khusus wordmark "Bukado" di logo. */
const wordmark = Playwrite_NZ_Guides({
  weight: "400",
  variable: "--font-wordmark",
  display: "swap",
});

export const fontVariables = [heading, body, display, hand, wordmark].map((f) => f.variable).join(" ");
