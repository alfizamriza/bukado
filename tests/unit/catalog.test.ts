import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

const { applyPromo, filterTemplates, normalizeSearch } = await import("@/lib/catalog");
import type { CatalogTemplate } from "@/lib/catalog";
import { formatRupiah } from "@/lib/format";

const now = Date.parse("2026-12-25T00:00:00Z");

describe("applyPromo", () => {
  it("tanpa promo", () => expect(applyPromo(2000, 0, null, now)).toEqual({ price: 2000, percent: 0 }));
  it("promo tanpa batas waktu", () => expect(applyPromo(1500, 20, null, now)).toEqual({ price: 1200, percent: 20 }));
  it("promo kedaluwarsa diabaikan", () => expect(applyPromo(1500, 20, "2026-12-01T00:00:00Z", now)).toEqual({ price: 1500, percent: 0 }));
  it("promo masih berlaku", () => expect(applyPromo(1500, 20, "2027-01-01T00:00:00Z", now).price).toBe(1200));
  it("dibulatkan ke rupiah", () => expect(applyPromo(1999, 15, null, now).price).toBe(1699));
});

const tpl = (over: Partial<CatalogTemplate>): CatalogTemplate => ({
  id: "x",
  slug: "x",
  componentKey: "x",
  isFree: false,
  freeDays: null,
  name: "X",
  tagline: null,
  description: null,
  thumbnailUrl: null,
  pricePerDay: 1000,
  effectivePricePerDay: 1000,
  promoPercent: 0,
  lifetimePrice: null,
  isFeatured: false,
  category: { slug: "undangan", name: "Undangan" },
  ...over,
});

describe("filterTemplates", () => {
  const list = [
    tpl({ id: "1", name: "Janji Senja", tagline: "Undangan pernikahan hangat" }),
    tpl({ id: "2", name: "Tiup Lilin", tagline: "Ucapan ulang tahun", category: { slug: "ucapan", name: "Ucapan" } }),
  ];
  it("kategori", () => expect(filterTemplates(list, { category: "ucapan" }).map((t) => t.id)).toEqual(["2"]));
  it("kata kunci, tidak peka huruf besar", () => expect(filterTemplates(list, { query: "PERNIKAHAN" }).map((t) => t.id)).toEqual(["1"]));
  it("semua kata harus cocok", () => expect(filterTemplates(list, { query: "ulang senja" })).toHaveLength(0));
  it("kosong = semua", () => expect(filterTemplates(list, {})).toHaveLength(2));
  it("normalisasi diakritik & spasi", () => expect(normalizeSearch("  Café   Ümlaut ")).toBe("cafe umlaut"));
});

describe("formatRupiah", () => {
  it("format id-ID", () => expect(formatRupiah(15000)).toBe("Rp 15.000"));
});
