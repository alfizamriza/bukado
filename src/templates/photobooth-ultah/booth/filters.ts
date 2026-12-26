/*
 * Filter foto photobooth (murni, bekerja pada ImageData).
 * Dipakai di browser (kanvas) dan bisa dites di Node.
 */

export type FilterId = "maroon" | "halftone" | "sepia" | "asli";

export const FILTERS: { id: FilterId; label: string }[] = [
  { id: "maroon", label: "Vintage maroon" },
  { id: "halftone", label: "Halftone B&W" },
  { id: "sepia", label: "Sepia booth" },
  { id: "asli", label: "Asli" },
];

const INK = [0x1a, 0x14, 0x14];
const MID = [0x8e, 0x2a, 0x22];
const CREAM = [0xf4, 0xea, 0xd8];
const HALFTONE_CELL = 6;

const lum = (r: number, g: number, b: number) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i]! - v) * t);
/** Hash deterministik 0..1 untuk butiran film (tanpa Math.random agar hasil stabil). */
const grain = (x: number, y: number) => {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** Terapkan filter; mengembalikan ImageData BARU (input tidak diubah). Alpha dipertahankan. */
export function applyFilter(src: ImageData, id: FilterId): ImageData {
  const { width: w, height: h } = src;
  const out = new Uint8ClampedArray(src.data);
  if (id === "asli") return { data: out, width: w, height: h, colorSpace: src.colorSpace } as ImageData;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const l = lum(out[i]!, out[i + 1]!, out[i + 2]!);
      let rgb: number[];
      if (id === "maroon") {
        // Duotone 3 titik: tinta → maroon → krem, dengan kontras sedikit dinaikkan.
        const t = Math.min(1, Math.max(0, (l - 0.5) * 1.2 + 0.5));
        rgb = t < 0.5 ? mix(INK, MID, t * 2) : mix(MID, CREAM, (t - 0.5) * 2);
      } else if (id === "halftone") {
        // Titik raster: makin gelap piksel, makin besar titik tinta di selnya.
        const cx = (x % HALFTONE_CELL) - HALFTONE_CELL / 2 + 0.5;
        const cy = (y % HALFTONE_CELL) - HALFTONE_CELL / 2 + 0.5;
        const dist = Math.sqrt(cx * cx + cy * cy) / (HALFTONE_CELL / Math.SQRT2);
        rgb = dist < 1 - l ? [26, 26, 26] : [238, 238, 238];
      } else {
        // Sepia + vignette + butiran.
        const r = out[i]!, g = out[i + 1]!, b = out[i + 2]!;
        const dx = x / w - 0.5, dy = y / h - 0.5;
        const v = 1 - Math.min(0.55, (dx * dx + dy * dy) * 1.4);
        const n = (grain(x, y) - 0.5) * 18;
        rgb = [(r * 0.393 + g * 0.769 + b * 0.189) * v + n, (r * 0.349 + g * 0.686 + b * 0.168) * v + n, (r * 0.272 + g * 0.534 + b * 0.131) * v + n];
      }
      out[i] = rgb[0]!;
      out[i + 1] = rgb[1]!;
      out[i + 2] = rgb[2]!;
    }
  }
  return { data: out, width: w, height: h, colorSpace: src.colorSpace } as ImageData;
}
