/** Pencarian katalog. Tanpa dependensi server supaya bisa dipakai di browser juga. */

export type SearchableTemplate = {
  name: string;
  tagline: string | null;
  description: string | null;
  category: { slug: string; name: string };
};

/** Normalisasi untuk pencarian: huruf kecil, tanpa diakritik, spasi tunggal. */
export function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const queryWords = (query: string) => normalizeSearch(query).split(" ").filter(Boolean);
const joinText = (parts: (string | null)[]) => normalizeSearch(parts.filter(Boolean).join(" "));
const tokens = (text: string) => text.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 4);

/** Filter katalog berdasarkan kategori dan kata kunci (semua kata harus cocok). */
export function filterTemplates<T extends SearchableTemplate>(templates: T[], opts: { category?: string; query?: string }): T[] {
  const words = queryWords(opts.query ?? "");
  return templates.filter((t) => {
    if (opts.category && t.category.slug !== opts.category) return false;
    if (!words.length) return true;
    const haystack = joinText([t.name, t.tagline, t.description, t.category.name]);
    return words.every((w) => haystack.includes(w));
  });
}

/** Jumlah salah ketik antara dua kata: huruf kurang, lebih, tertukar, atau salah. */
export function typoDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const change = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + change);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** Kata pendek harus persis; makin panjang katanya, makin banyak typo yang dimaafkan. */
const allowedTypos = (word: string) => (word.length < 4 ? 0 : word.length < 6 ? 1 : 2);

/** Kata terdekat dari satu template. Kata yang hanya ada di deskripsi kalah bila jaraknya sama. */
function closestWord(word: string, main: string, description: string): { word: string; cost: number } | null {
  if (main.includes(word) || description.includes(word)) return { word, cost: 0 };
  let best: { word: string; cost: number } | null = null;
  for (const [text, penalty] of [[main, 0], [description, 0.5]] as const) {
    for (const candidate of tokens(text)) {
      if (Math.abs(candidate.length - word.length) > allowedTypos(word)) continue;
      const distance = typoDistance(word, candidate);
      if (distance <= allowedTypos(word) && (!best || distance + penalty < best.cost)) best = { word: candidate, cost: distance + penalty };
    }
  }
  return best;
}

/** Kata kunci yang sudah dibetulkan, atau null bila tidak ada yang cukup mirip. */
function correctQuery(templates: SearchableTemplate[], query: string): string | null {
  let best: { query: string; cost: number } | null = null;
  for (const t of templates) {
    const main = joinText([t.name, t.tagline, t.category.name]);
    const description = joinText([t.description]);
    const matches = queryWords(query).map((w) => closestWord(w, main, description));
    if (!matches.every((m) => m !== null)) continue;
    const cost = matches.reduce((sum, m) => sum + m.cost, 0);
    if (!best || cost < best.cost) best = { query: matches.map((m) => m.word).join(" "), cost };
  }
  return best?.query ?? null;
}

/**
 * Cari yang persis dulu. Bila kosong, betulkan typo lalu cari lagi;
 * `correctedQuery` berisi kata kunci yang akhirnya dipakai.
 */
export function searchTemplates<T extends SearchableTemplate>(
  templates: T[],
  opts: { category?: string; query?: string },
): { results: T[]; correctedQuery: string | null } {
  const results = filterTemplates(templates, opts);
  // Kata yang ada di kategori lain bukan typo, jadi jangan diganti kata lain.
  if (results.length || !opts.query || filterTemplates(templates, { query: opts.query }).length) return { results, correctedQuery: null };
  const correctedQuery = correctQuery(filterTemplates(templates, { category: opts.category }), opts.query);
  return correctedQuery ? { results: filterTemplates(templates, { ...opts, query: correctedQuery }), correctedQuery } : { results, correctedQuery };
}
