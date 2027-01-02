import type { Bloom, BouquetArt } from "./bouquet";
import type { Plant } from "./layout";

/*
 * Semua gambar ada di public/kebun-bunga/. Ganti isi file dengan nama yang sama
 * untuk memakai ilustrasi lain; kode tidak perlu diubah.
 * Prompt pembuatan gambar: docs/prompt-gambar-kebun-bunga.md.
 */
export const asset = (name: string) => `/kebun-bunga/${name}.webp`;

export const PLANT_ART: Record<Plant, string> = {
  daisy: "bunga-daisy",
  poppy: "bunga-poppy",
  peony: "bunga-peony",
  kosmos: "bunga-kosmos",
  kuning: "bunga-kuning",
  biru: "bunga-biru",
  putih: "bunga-putih",
  lavender: "lavender",
  rumput: "rumpun-rumput",
};

/** Foto contoh untuk demo & pratinjau saat pembuat belum mengunggah foto. */
export const SAMPLE_PHOTOS = [1, 2, 3, 4, 5].map((n) => asset(`contoh-${n}`));
export const SAMPLE_COUPLE = asset("contoh-berdua");

const cache = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(src: string): Promise<HTMLImageElement> {
  let p = cache.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous"; // wajib agar bisa menjadi tekstur WebGL
      img.onload = () => resolve(img);
      img.onerror = () => {
        cache.delete(src);
        reject(new Error(`Gagal memuat ${src}`));
      };
      img.src = src;
    });
    cache.set(src, p);
  }
  return p;
}

export async function loadBouquetArt(): Promise<BouquetArt> {
  const names = { ...PLANT_ART, daun: "daun", pita: "pita" } as Record<Bloom | "daun" | "pita" | "rumput", string>;
  const entries = await Promise.all(
    Object.entries(names)
      .filter(([k]) => k !== "rumput")
      .map(async ([k, file]) => [k, await loadImage(asset(file))] as const),
  );
  return Object.fromEntries(entries) as BouquetArt;
}
