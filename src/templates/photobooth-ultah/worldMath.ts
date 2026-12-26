/** Ukuran viewBox peta dunia (proyeksi equirectangular). */
export const MAP_W = 1000;
export const MAP_H = 500;

/** Koordinat geografis → titik di viewBox peta dunia. */
export function project(lat: number, lng: number): { x: number; y: number } {
  return { x: ((lng + 180) / 360) * MAP_W, y: ((90 - lat) / 180) * MAP_H };
}
