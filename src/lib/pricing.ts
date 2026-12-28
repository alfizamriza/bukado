/*
 * Perhitungan harga — fungsi murni, dipakai server saat membuat order
 * (sumber kebenaran) dan klien untuk ringkasan tampilan (hanya perkiraan).
 *
 *   subtotal = hari × harga_per_hari_efektif   (Selamanya: harga Selamanya template)
 *   diskon paket = subtotal × diskon_paket%
 *   promo = dari kode promo, dihitung setelah diskon paket
 *   total = subtotal − diskon paket − promo   (minimal Rp1.000)
 */

/** Minimal nominal transaksi yang dikirim ke payment gateway. */
export const MIN_TOTAL = 1000;
/** Batas teknis durasi custom (100 tahun); paket Selamanya tersedia untuk jangka lebih panjang. */
export const CUSTOM_DAYS_HARD_MAX = 36_500;

export type PricingTemplate = {
  /** Harga per hari setelah promo katalog (harga coret) yang sedang berlaku. */
  effectivePricePerDay: number;
  lifetimePrice: number | null;
};

export type PricingPackage = {
  id: string;
  name: string;
  durationDays: number | null;
  isLifetime: boolean;
  discountPercent: number;
};

export type CustomRules = { isActive: boolean; minDays: number; maxDays: number | null; discountPercent: number };

export type PricingPromo = {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minAmount: number;
};

export type Selection = { type: "package"; pkg: PricingPackage } | { type: "custom"; days: number };

export type Quote = {
  packageId: string | null;
  packageName: string;
  isLifetime: boolean;
  days: number | null;
  pricePerDay: number;
  subtotal: number;
  packageDiscount: number;
  promoDiscount: number;
  promo: { id: string; code: string } | null;
  total: number;
};

export type QuoteResult = { ok: true; quote: Quote; promoError?: string } | { ok: false; error: string };

const pct = (amount: number, percent: number) => Math.round((amount * percent) / 100);

/**
 * Hitung harga. Kode promo yang tidak memenuhi syarat tidak menggagalkan
 * perhitungan: total dihitung tanpa promo dan alasannya dikembalikan di `promoError`.
 */
export function quotePrice(template: PricingTemplate, selection: Selection, rules: CustomRules, promo: PricingPromo | null): QuoteResult {
  let packageId: string | null = null;
  let packageName: string;
  let isLifetime = false;
  let days: number | null;
  let subtotal: number;
  let discountPercent: number;

  if (selection.type === "package") {
    const pkg = selection.pkg;
    packageId = pkg.id;
    packageName = pkg.name;
    if (pkg.isLifetime) {
      if (template.lifetimePrice === null) return { ok: false, error: "Paket Selamanya tidak tersedia untuk template ini." };
      isLifetime = true;
      days = null;
      subtotal = template.lifetimePrice;
    } else {
      if (!pkg.durationDays || pkg.durationDays < 1) return { ok: false, error: "Paket tidak valid." };
      days = pkg.durationDays;
      subtotal = days * template.effectivePricePerDay;
    }
    discountPercent = pkg.discountPercent;
  } else {
    if (!rules.isActive) return { ok: false, error: "Durasi custom sedang tidak tersedia." };
    const d = selection.days;
    const max = Math.min(rules.maxDays ?? CUSTOM_DAYS_HARD_MAX, CUSTOM_DAYS_HARD_MAX);
    if (!Number.isInteger(d) || d < rules.minDays) return { ok: false, error: `Durasi minimal ${rules.minDays} hari.` };
    if (d > max) return { ok: false, error: `Durasi maksimal ${max.toLocaleString("id-ID")} hari. Pilih paket Selamanya untuk lebih lama.` };
    days = d;
    packageName = `Custom ${d} hari`;
    subtotal = d * template.effectivePricePerDay;
    discountPercent = rules.discountPercent;
  }

  const packageDiscount = pct(subtotal, discountPercent);
  const afterPackage = subtotal - packageDiscount;
  if (afterPackage < MIN_TOTAL) return { ok: false, error: "Total pembayaran minimal Rp 1.000. Pilih durasi yang lebih panjang." };

  let promoDiscount = 0;
  let promoError: string | undefined;
  let appliedPromo: Quote["promo"] = null;
  if (promo) {
    if (afterPackage < promo.minAmount) {
      promoError = `Kode ${promo.code} berlaku untuk pembelian minimal Rp ${promo.minAmount.toLocaleString("id-ID")}.`;
    } else {
      const raw = promo.type === "percent" ? pct(afterPackage, promo.value) : promo.value;
      // Promo tidak boleh membuat total di bawah batas minimal pembayaran.
      promoDiscount = Math.max(0, Math.min(raw, afterPackage - MIN_TOTAL));
      appliedPromo = { id: promo.id, code: promo.code };
    }
  }

  return {
    ok: true,
    promoError,
    quote: {
      packageId,
      packageName,
      isLifetime,
      days,
      pricePerDay: template.effectivePricePerDay,
      subtotal,
      packageDiscount,
      promoDiscount,
      promo: appliedPromo,
      total: afterPackage - promoDiscount,
    },
  };
}

/** Normalisasi kode promo dari input user. */
export function normalizePromoCode(input: string): string {
  return input.trim().toUpperCase();
}
