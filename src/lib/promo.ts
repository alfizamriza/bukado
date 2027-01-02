/** Harga per hari setelah promo katalog. Dibulatkan ke rupiah terdekat. */
export function applyPromo(price: number, promoPercent: number, promoUntil: string | null, nowMs: number): { price: number; percent: number } {
  const active = promoPercent > 0 && (!promoUntil || Date.parse(promoUntil) > nowMs);
  return active ? { price: Math.round((price * (100 - promoPercent)) / 100), percent: promoPercent } : { price, percent: 0 };
}
