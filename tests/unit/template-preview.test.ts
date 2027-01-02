import { describe, expect, it } from "vitest";
import { cardFromForm } from "@/lib/admin/template-preview";

const now = Date.parse("2026-12-25T00:00:00Z");

function card(fields: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries({ name: "Kebun Bunga", price_per_day: "5000", promo_percent: "0", promo_until: "", free_days: "", ...fields })) fd.set(k, v);
  return cardFromForm(fd, "kebun-bunga", now);
}

describe("cardFromForm", () => {
  it("harga biasa", () => expect(card({})).toEqual({ slug: "kebun-bunga", name: "Kebun Bunga", pricePerDay: 5000, effectivePricePerDay: 5000, promoPercent: 0, isFree: false, freeDays: null }));
  it("diskon aktif", () => expect(card({ promo_percent: "20" })).toMatchObject({ effectivePricePerDay: 4000, promoPercent: 20 }));
  it("batas diskon dibaca sebagai WIB", () => {
    // 25 Des 2026 00.00 UTC = 07.00 WIB
    expect(card({ promo_percent: "20", promo_until: "2026-12-25T06:59" }).promoPercent).toBe(0);
    expect(card({ promo_percent: "20", promo_until: "2026-12-25T07:01" }).promoPercent).toBe(20);
  });
  it("gratis dengan dan tanpa batas hari", () => {
    expect(card({ is_free: "on", free_days: "7" })).toMatchObject({ isFree: true, freeDays: 7 });
    expect(card({ is_free: "on" })).toMatchObject({ isFree: true, freeDays: null });
  });
  it("isian kosong atau di luar batas tidak merusak kartu", () => {
    expect(card({ price_per_day: "", promo_percent: "" })).toMatchObject({ pricePerDay: 0, effectivePricePerDay: 0, promoPercent: 0 });
    expect(card({ price_per_day: "-5", promo_percent: "150" })).toMatchObject({ pricePerDay: 0, promoPercent: 90 });
  });
});
