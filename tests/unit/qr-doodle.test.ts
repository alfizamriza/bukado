import jsQR from "jsqr";
import QRCode from "qrcode";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { buildQrSvg, DEFAULT_QR_CONFIG, qrConfigSchema, qrContrast, type QrConfig } from "@/lib/qr";
import { drawableText, drawIcon, FRAMES, ICONS } from "@/lib/qr-art";
import { DOODLE_SIZE, solveQr } from "@/lib/qr-doodle";

const LINK = "https://bukado-beta.vercel.app/raka-nadia";
const LONG = `https://bukado-beta.vercel.app/${"raka-nadia-".repeat(4).slice(0, 39)}x`;
const doodle = (says: string, seed: number): QrConfig => ({ ...DEFAULT_QR_CONFIG, fg: "#5b2290", bg: "#ffffff", doodle: { says, seed, tint: "#ffc9da" } });

async function scan(svg: string, { rotate = 0, blur = 0, px = 600 } = {}) {
  let img = sharp(Buffer.from(svg)).flatten({ background: "#ffffff" }).resize(px).rotate(rotate, { background: "#ffffff" });
  if (blur) img = sharp(await img.png().toBuffer()).blur(blur);
  const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data ?? null;
}

describe("isi bebas QR", () => {
  const n = DOODLE_SIZE;
  /** Gambar matriks mentah lalu baca lagi: membuktikan data dan koreksi galatnya sah. */
  const read = (dark: Uint8Array) => {
    const s = 4;
    const w = (n + 8) * s;
    const px = new Uint8ClampedArray(w * w * 4).fill(255);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const [mx, my] = [Math.floor(x / s) - 4, Math.floor(y / s) - 4];
      if (mx >= 0 && my >= 0 && mx < n && my < n && dark[my * n + mx]) px.fill(0, (y * w + x) * 4, (y * w + x) * 4 + 3);
    }
    return jsQR(px, w, w);
  };

  it("modul pesan sama dengan keluaran pustaka qrcode", () => {
    // Dengan keinginan = QR standar, hasilnya harus persis QR standar itu.
    for (let mask = 0; mask < 8; mask++) {
      const ref = Uint8Array.from(QRCode.create([{ data: new TextEncoder().encode(LINK), mode: "byte" }], { version: 10, errorCorrectionLevel: "L", maskPattern: mask as 0 }).modules.data as ArrayLike<number>, (v) => (v ? 1 : 0));
      expect([...solveQr(LINK, { dark: ref, weight: new Float32Array(n * n).fill(1) }).dark]).toEqual([...ref]);
    }
  });

  it("mengikuti gambar pada sebagian besar modul dan tetap terbaca", () => {
    const dark = Uint8Array.from({ length: n * n }, (_, i) => (Math.hypot((i % n) - 28, Math.floor(i / n) - 28) < 14 ? 1 : 0));
    const weight = Float32Array.from({ length: n * n }, (_, i) => (Math.hypot((i % n) - 28, Math.floor(i / n) - 28) < 17 ? 5 : 1));
    const out = solveQr(LINK, { dark, weight });
    let [same, all] = [0, 0];
    out.dark.forEach((v, i) => {
      if (weight[i] !== 5 || out.fixed[i]) return;
      all++;
      if (v === dark[i]) same++;
    });
    expect(same / all).toBeGreaterThan(0.9);
    expect(read(out.dark)?.data).toBe(LINK);
  });
});

describe("QR Coretan bisa dipindai", () => {
  const says = ["Kado untuk kamu", "", "Nadia", "Selamat ulang tahun!", "Aku ❤ kamu", "WWWWWWWWWWWWWWWWWWWWWWWW"];
  // Satu pembaca kadang meleset pada satu ukuran; perancang mengganti susunan yang begitu.
  it.each(says)("%s", async (text) => {
    for (let seed = 0; seed < 4; seed++) {
      const svg = buildQrSvg(LINK, doodle(text, seed), 1024);
      const read = await Promise.all([scan(svg), scan(svg, { px: 700 }), scan(svg, { rotate: 12 }), scan(svg, { px: 420, blur: 0.8 }), scan(buildQrSvg(LONG, doodle(text, seed), 1024))]);
      const right = read.filter((v, i) => v === (i === 4 ? LONG : LINK)).length;
      expect(read.every((v) => v === null || v === LINK || v === LONG)).toBe(true);
      expect(right, `acakan ${seed}`).toBeGreaterThanOrEqual(4);
    }
  });

  it("link yang terlalu panjang kembali ke QR biasa", async () => {
    const link = `https://contoh.test/${"a".repeat(160)}`;
    expect(await scan(buildQrSvg(link, doodle("Halo", 1), 1024), { px: 900 })).toBe(link);
  });
});

describe("gambar dan pengaturan Coretan", () => {
  it("huruf yang tidak dikenal dibuang, aksen dan hati disederhanakan", () => {
    expect(drawableText("  Café  💜 <b>日本</b> ")).toBe("Cafe ♥ bb");
  });

  it("ikon muat di selnya dan bingkai tidak menutup kotak penyelaras", () => {
    for (const [name, icon] of Object.entries({ ...FRAMES, ...ICONS })) for (const s of drawIcon(icon, 0, 0)) for (const l of s.lines) for (const [x, y] of l) {
      expect(Math.max(Math.abs(x), Math.abs(y)), name).toBeLessThanOrEqual(6.1);
      if (name in FRAMES) expect(Math.max(Math.abs(x), Math.abs(y)), name).toBeGreaterThanOrEqual(3.3);
    }
  });

  it("hasil tetap sama untuk acakan yang sama dan tidak memuat teks pengguna", () => {
    const a = buildQrSvg(LINK, doodle('<script>"x"', 3));
    expect(a).toBe(buildQrSvg(LINK, doodle('<script>"x"', 3)));
    expect(a).not.toContain("script");
    expect(a).not.toBe(buildQrSvg(LINK, doodle('<script>"x"', 4)));
  });

  it("skema menolak warna dan acakan yang tidak sah; kontras memperhitungkan warna isi", () => {
    expect(qrConfigSchema.safeParse({ doodle: { says: "Hai", seed: 1, tint: "red" } }).success).toBe(false);
    expect(qrConfigSchema.safeParse({ doodle: { says: "Hai", seed: -1, tint: "#ffffff" } }).success).toBe(false);
    expect(qrContrast({ ...doodle("Hai", 1), doodle: { says: "Hai", seed: 1, tint: "#5b2290" } })).toBeLessThan(1.1);
  });
});
