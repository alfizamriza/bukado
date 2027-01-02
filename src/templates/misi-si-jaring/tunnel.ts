/* Tata letak lorong waktu (murni, tanpa Three.js). Kamera maju ke arah z negatif. */

export type Wall = "kanan" | "langit" | "kiri" | "lantai";
const WALLS: Wall[] = ["kanan", "kiri", "langit", "kanan", "lantai", "kiri"];
export const GAP = 9;
const LEAD = 11;

export type TunnelPlan = { photos: { wall: Wall; z: number }[]; shards: { x: number; y: number; z: number }[]; end: number };

export function planTunnel(photos: number, shards: number): TunnelPlan {
  const end = -(LEAD + Math.max(0, photos - 1) * GAP + 2);
  return {
    photos: Array.from({ length: photos }, (_, i) => ({ wall: WALLS[i % WALLS.length]!, z: -(LEAD + i * GAP) })),
    shards: Array.from({ length: shards }, (_, i) => ({ x: Math.sin(i * 2.4 + 0.8) * 0.5, y: Math.cos(i * 2.4) * 0.42, z: end * ((i + 0.55) / shards) - 5 })),
    end,
  };
}

/** Pecahan yang hampir terlewat ikut maju di depan kamera, jadi tidak bisa tertinggal. */
export const shardZ = (z: number, camera: number) => Math.min(z, camera - 5);

/** Panjang guliran lorong dalam tinggi layar. */
export const tunnelScroll = (photos: number) => 1.5 + photos * 0.9;
