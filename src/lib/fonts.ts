import { Outfit, Playwrite_NZ_Guides } from "next/font/google";

/*
 * Font brand (lihat brand.fonts di bukado.config.ts).
 * next/font mewajibkan import statis, jadi saat mengganti font di
 * bukado.config.ts, ganti juga import di file ini.
 *
 * Judul dan isi sama-sama Outfit; kesan mewahnya datang dari kontras bobot:
 * judul ExtraBold (800) dengan tracking rapat, isi Regular (400) yang lega.
 * Kedua instance memakai file font yang sama, jadi browser hanya mengunduh sekali.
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

/** Font tulisan tangan khusus wordmark "Bukado" di logo. */
const wordmark = Playwrite_NZ_Guides({
  weight: "400",
  variable: "--font-wordmark",
  display: "swap",
});

export const fontVariables = `${heading.variable} ${body.variable} ${wordmark.variable}`;
