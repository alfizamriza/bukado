import type { CardTemplate } from "@/lib/catalog";
import { applyPromo } from "@/lib/promo";
import { formBool, wibLocalToIso } from "./form";

/** Bilangan bulat dari isian yang mungkin belum lengkap diketik; tidak valid → 0. */
function draftInt(value: FormDataEntryValue | null, max: number): number {
  const n = Math.trunc(Number(value));
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), max) : 0;
}

/** Isian form edit template (belum disimpan) → data kartu katalog. */
export function cardFromForm(fd: FormData, slug: string, nowMs: number): CardTemplate {
  const pricePerDay = draftInt(fd.get("price_per_day"), 10_000_000);
  const promo = applyPromo(pricePerDay, draftInt(fd.get("promo_percent"), 90), wibLocalToIso(fd.get("promo_until")), nowMs);
  return {
    slug,
    name: String(fd.get("name") ?? "").trim(),
    pricePerDay,
    effectivePricePerDay: promo.price,
    promoPercent: promo.percent,
    isFree: formBool(fd, "is_free"),
    freeDays: draftInt(fd.get("free_days"), 3650) || null,
  };
}
