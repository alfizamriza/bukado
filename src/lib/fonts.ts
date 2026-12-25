import { Bricolage_Grotesque, DM_Sans } from "next/font/google";

/*
 * Font brand (lihat brand.fonts di bukado.config.ts).
 * next/font mewajibkan import statis, jadi saat mengganti font di
 * bukado.config.ts, ganti juga import di file ini — hanya dua baris.
 */
const heading = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-heading",
  display: "swap",
});

const body = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-body",
  display: "swap",
});

export const fontVariables = `${heading.variable} ${body.variable}`;
