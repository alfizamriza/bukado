/*
 * Koordinat lokasi (lat, lng) untuk field `coords`.
 * Menerima salinan angka dari Google Maps ("-6.2088, 106.8456") atau link
 * Google Maps yang memuat koordinat (".../@lat,lng,14z" atau "?q=lat,lng").
 */

export type Coords = { lat: number; lng: number };

const NUM = String.raw`(-?\d{1,3}(?:\.\d+)?)`;
const PATTERNS = [
  new RegExp(String.raw`^\s*${NUM}\s*,\s*${NUM}\s*$`),
  new RegExp(String.raw`@${NUM},${NUM}`),
  new RegExp(String.raw`[?&](?:q|query|ll)=${NUM}(?:,|%2C)\s*${NUM}`, "i"),
];

export function parseCoords(input: string): Coords | null {
  const value = input.trim().slice(0, 2000);
  if (!value) return null;
  for (const re of PATTERNS) {
    const m = re.exec(value);
    if (!m) continue;
    const lat = Number(m[1]);
    const lng = Number(m[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
    return null;
  }
  return null;
}

/** Bentuk simpan baku: "lat,lng" dengan maksimal 5 desimal (±1 m). */
export function formatCoords(c: Coords): string {
  const f = (n: number) => String(Math.round(n * 1e5) / 1e5);
  return `${f(c.lat)},${f(c.lng)}`;
}
