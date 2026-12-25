import { describe, expect, it } from "vitest";
import { CUSTOM_DAYS_HARD_MAX, normalizePromoCode, quotePrice, type CustomRules, type PricingPackage, type PricingPromo } from "@/lib/pricing";

const tpl = { effectivePricePerDay: 2000, lifetimePrice: 249000 };
const rules: CustomRules = { isActive: true, minDays: 1, maxDays: null, discountPercent: 0 };
const pkg = (over: Partial<PricingPackage>): PricingPackage => ({
  id: "p",
  name: "30 Hari",
  durationDays: 30,
  isLifetime: false,
  discountPercent: 20,
  ...over,
});
const promo = (over: Partial<PricingPromo>): PricingPromo => ({ id: "pr", code: "HEMAT", type: "percent", value: 10, minAmount: 0, ...over });

const quote = (r: ReturnType<typeof quotePrice>) => {
  if (!r.ok) throw new Error(r.error);
  return r.quote;
};

describe("quotePrice — paket", () => {
  it("30 hari diskon 20%", () => {
    const q = quote(quotePrice(tpl, { type: "package", pkg: pkg({}) }, rules, null));
    expect(q).toMatchObject({ days: 30, subtotal: 60000, packageDiscount: 12000, promoDiscount: 0, total: 48000, isLifetime: false });
  });

  it("Selamanya memakai harga Selamanya template", () => {
    const q = quote(quotePrice(tpl, { type: "package", pkg: pkg({ isLifetime: true, durationDays: null, discountPercent: 0, name: "Selamanya" }) }, rules, null));
    expect(q).toMatchObject({ days: null, isLifetime: true, subtotal: 249000, total: 249000 });
  });

  it("Selamanya ditolak bila template tidak menyediakannya", () => {
    const r = quotePrice({ ...tpl, lifetimePrice: null }, { type: "package", pkg: pkg({ isLifetime: true, durationDays: null }) }, rules, null);
    expect(r.ok).toBe(false);
  });

  it("memakai harga per hari setelah promo katalog", () => {
    const q = quote(quotePrice({ effectivePricePerDay: 1200, lifetimePrice: null }, { type: "package", pkg: pkg({ durationDays: 7, discountPercent: 0 }) }, rules, null));
    expect(q.total).toBe(8400);
  });
});

describe("quotePrice — custom", () => {
  it("hari × harga", () => {
    expect(quote(quotePrice(tpl, { type: "custom", days: 12 }, rules, null))).toMatchObject({ days: 12, subtotal: 24000, total: 24000, packageId: null, packageName: "Custom 12 hari" });
  });
  it("diskon custom dari aturan", () => {
    expect(quote(quotePrice(tpl, { type: "custom", days: 10 }, { ...rules, discountPercent: 5 }, null)).total).toBe(19000);
  });
  it("menolak di bawah minimal, pecahan, dan di atas batas", () => {
    expect(quotePrice(tpl, { type: "custom", days: 0 }, rules, null).ok).toBe(false);
    expect(quotePrice(tpl, { type: "custom", days: 1.5 }, rules, null).ok).toBe(false);
    expect(quotePrice(tpl, { type: "custom", days: CUSTOM_DAYS_HARD_MAX + 1 }, rules, null).ok).toBe(false);
    expect(quotePrice(tpl, { type: "custom", days: 31 }, { ...rules, maxDays: 30 }, null).ok).toBe(false);
  });
  it("menolak saat custom dinonaktifkan", () => {
    expect(quotePrice(tpl, { type: "custom", days: 5 }, { ...rules, isActive: false }, null).ok).toBe(false);
  });
  it("menolak total di bawah Rp1.000", () => {
    expect(quotePrice({ effectivePricePerDay: 500, lifetimePrice: null }, { type: "custom", days: 1 }, rules, null).ok).toBe(false);
  });
});

describe("quotePrice — kode promo", () => {
  it("persen dihitung setelah diskon paket", () => {
    const q = quote(quotePrice(tpl, { type: "package", pkg: pkg({}) }, rules, promo({})));
    expect(q).toMatchObject({ packageDiscount: 12000, promoDiscount: 4800, total: 43200, promo: { code: "HEMAT" } });
  });
  it("nominal tetap", () => {
    expect(quote(quotePrice(tpl, { type: "custom", days: 10 }, rules, promo({ type: "fixed", value: 5000 }))).total).toBe(15000);
  });
  it("tidak membuat total di bawah Rp1.000", () => {
    const q = quote(quotePrice(tpl, { type: "custom", days: 3 }, rules, promo({ type: "fixed", value: 100000 })));
    expect(q.total).toBe(1000);
    expect(q.subtotal - q.packageDiscount - q.promoDiscount).toBe(q.total);
  });
  it("minimal belanja tidak terpenuhi → tanpa promo + alasan", () => {
    const r = quotePrice(tpl, { type: "custom", days: 2 }, rules, promo({ minAmount: 10000 }));
    expect(r.ok && r.quote.promoDiscount === 0 && r.quote.promo === null && r.promoError).toBeTruthy();
  });
  it("normalisasi kode", () => expect(normalizePromoCode("  kadoPertama ")).toBe("KADOPERTAMA"));
});
