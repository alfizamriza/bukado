/*
 * Tingkat kualitas Kebun Bunga (murni, tanpa Three.js). Dipilih dari ciri
 * perangkat, lalu diturunkan sendiri bila gambar tidak sanggup mengejar layar.
 */

export type Tier = 0 | 1 | 2;

export type Quality = {
  name: "rendah" | "sedang" | "tinggi";
  /** Bloom, berkas cahaya, dan grading sebagai satu lintasan akhir. */
  post: boolean;
  bloomLevels: number;
  /** Ukuran berkas cahaya & pantulan dibanding layar. 0 = mati. */
  rays: number;
  mirror: number;
  /** Peta normal & kekasaran. */
  pbr: boolean;
  blades: number;
  motes: number;
};

export const QUALITY: readonly [Quality, Quality, Quality] = [
  { name: "rendah", post: false, bloomLevels: 0, rays: 0, mirror: 0, pbr: false, blades: 2500, motes: 24 },
  { name: "sedang", post: true, bloomLevels: 4, rays: 1 / 6, mirror: 0.34, pbr: true, blades: 9000, motes: 50 },
  { name: "tinggi", post: true, bloomLevels: 5, rays: 1 / 4, mirror: 0.5, pbr: true, blades: 22000, motes: 90 },
];

export type Device = { small: boolean; memory?: number; cores?: number; renderer: string; floatTargets: boolean };

export function pickTier(d: Device): Tier {
  // Bloom butuh tekstur pecahan; penggambar perangkat lunak terlalu lambat untuk efek apa pun.
  if (!d.floatTargets || /swiftshader|llvmpipe|software|basic render/i.test(d.renderer)) return 0;
  if ((d.memory ?? 8) <= 3 || (d.cores ?? 8) < 4) return 0;
  return d.small ? 1 : 2;
}

export type Level = { tier: Tier; dpr: number };

const SLOW_MS = 24;
const WINDOW = 50;
const MIN_DPR = 0.8;

/**
 * Turun satu langkah tiap ±50 frame yang lambat: tingkat efek dulu, lalu
 * resolusi. Layar yang memang dikunci 30 Hz (mode hemat daya) tidak menjadi
 * lebih cepat walau sudah paling ringan; di sana kualitas semula dikembalikan.
 */
export class Governor {
  private frames = -5;
  private spent = 0;
  private origin: (Level & { mean: number }) | null = null;
  private done = false;

  constructor(private level: Level) {}

  /** Catat satu frame. Mengembalikan kualitas baru bila perlu berubah. */
  sample(ms: number): Level | null {
    if (this.done || ms > 250) return null; // tab baru aktif lagi
    this.frames++;
    if (this.frames <= 0) return null;
    this.spent += ms;
    if (this.frames < WINDOW) return null;
    const mean = this.spent / this.frames;
    this.frames = -5; // lewati sendatan sesaat setelah perubahan
    this.spent = 0;
    if (mean < SLOW_MS) return null;
    this.origin ??= { ...this.level, mean };
    const { tier, dpr } = this.level;
    if (tier > 0) this.level = { tier: (tier - 1) as Tier, dpr };
    else if (dpr > MIN_DPR) this.level = { tier, dpr: Math.max(MIN_DPR, dpr * 0.75) };
    else {
      this.done = true;
      if (mean <= this.origin.mean * 0.9) return null;
      this.level = { tier: this.origin.tier, dpr: this.origin.dpr };
    }
    return this.level;
  }
}
