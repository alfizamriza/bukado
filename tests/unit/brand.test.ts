import { describe, expect, it } from "vitest";
import { brand, siteUrl } from "@brand";

/** Rasio kontras WCAG. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

describe("bukado.config", () => {
  it("berisi identitas brand", () => {
    expect(brand.name).toBe("Bukado");
    expect(brand.tagline).toBe("Scan, buka, senyum.");
  });

  it("semua warna berformat hex 6 digit", () => {
    for (const value of Object.values(brand.colors)) expect(value).toMatch(/^#[0-9A-F]{6}$/i);
  });

  it("pasangan teks utama memenuhi kontras AA (≥ 4.5)", () => {
    const c = brand.colors;
    expect(contrast(c.ink, c.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#FFFFFF", c.primary)).toBeGreaterThanOrEqual(4.5); // tombol primary
    expect(contrast(c.ink, c.sun)).toBeGreaterThanOrEqual(4.5); // tombol sun
    expect(contrast(c.ink, c.accent)).toBeGreaterThanOrEqual(4.5); // tombol pink
    expect(contrast(c.muted, c.bg)).toBeGreaterThanOrEqual(4.5); // teks sekunder
  });

  it("siteUrl memakai env bila ada dan membuang garis miring akhir", () => {
    const old = process.env.NEXT_PUBLIC_SITE_URL;
    process.env.NEXT_PUBLIC_SITE_URL = "https://contoh.vercel.app/";
    expect(siteUrl()).toBe("https://contoh.vercel.app");
    delete process.env.NEXT_PUBLIC_SITE_URL;
    expect(siteUrl()).toBe(`https://${brand.domain}`);
    if (old !== undefined) process.env.NEXT_PUBLIC_SITE_URL = old;
  });
});
