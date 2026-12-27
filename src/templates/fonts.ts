import { Caveat, Fredoka, Great_Vibes, Lora, Nunito, Outfit, Playfair_Display } from "next/font/google";
import type { TemplateFontKey } from "./types";

/*
 * Font yang boleh dipilih template. preload: false → browser hanya mengunduh
 * font yang benar-benar dipakai CSS halaman itu, jadi aman didaftarkan semua.
 */
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["500", "700"], style: ["normal", "italic"], variable: "--tf-playfair", preload: false, display: "swap" });
const greatVibes = Great_Vibes({ subsets: ["latin"], weight: "400", variable: "--tf-great-vibes", preload: false, display: "swap" });
const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--tf-fredoka", preload: false, display: "swap" });
const caveat = Caveat({ subsets: ["latin"], weight: ["500", "700"], variable: "--tf-caveat", preload: false, display: "swap" });
const nunito = Nunito({ subsets: ["latin"], weight: ["400", "600", "800"], variable: "--tf-nunito", preload: false, display: "swap" });
const outfit = Outfit({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700", "800"], variable: "--tf-outfit", preload: false, display: "swap" });
const lora = Lora({ subsets: ["latin"], weight: ["400", "600"], style: ["normal", "italic"], variable: "--tf-lora", preload: false, display: "swap" });

export const templateFontVariables = [playfair, greatVibes, fredoka, caveat, nunito, lora, outfit]
  .map((f) => f.variable)
  .join(" ");

export const fontFamily: Record<TemplateFontKey, string> = {
  playfair: "var(--tf-playfair), Georgia, serif",
  greatVibes: "var(--tf-great-vibes), cursive",
  fredoka: "var(--tf-fredoka), system-ui, sans-serif",
  caveat: "var(--tf-caveat), cursive",
  nunito: "var(--tf-nunito), system-ui, sans-serif",
  lora: "var(--tf-lora), Georgia, serif",
  outfit: "var(--tf-outfit), system-ui, sans-serif",
};
