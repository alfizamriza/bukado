/*
 * Batas laju sederhana di memori (per instance server). Cukup untuk meredam
 * spam dari satu sumber; bukan pengganti batas di level infrastruktur.
 */
const buckets = new Map<string, number[]>();

/** Catat satu percobaan untuk `key`. true = melebihi batas (tolak). */
export function hitRateLimit(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  const recent = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    buckets.set(key, recent);
    return true;
  }
  recent.push(now);
  buckets.set(key, recent);
  if (buckets.size > 10_000) buckets.clear();
  return false;
}
