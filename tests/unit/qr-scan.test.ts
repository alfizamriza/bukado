import jsQR from "jsqr";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { buildQrSvg, DEFAULT_QR_CONFIG, parseQrConfig, type QrConfig } from "@/lib/qr";
import { QR_SHAPES } from "@/lib/qr-shapes";

const URL_ = "https://kadolink.vercel.app/raka-nadia";

async function scan(config: QrConfig, { url = URL_, px = 600, background = "#ffffff", rotate = 0 } = {}): Promise<string | null> {
  const svg = buildQrSvg(url, config, px);
  const { data, info } = await sharp(Buffer.from(svg)).rotate(rotate, { background }).flatten({ background }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data ?? null;
}

describe("QR bisa dipindai", () => {
  const variants: [string, Partial<QrConfig>][] = [
    ["default (rounded + logo + bingkai)", {}],
    ["square tanpa logo", { style: "square", logo: false, frame: "none" }],
    ["dots + logo", { style: "dots" }],
    ["warna kustom", { fg: "#7a1f3d", bg: "#fff4e6" }],
  ];
  for (const [name, patch] of variants) {
    it(name, async () => {
      expect(await scan({ ...DEFAULT_QR_CONFIG, ...patch })).toBe(URL_);
    });
  }
});

describe("QR berbentuk bisa dipindai", () => {
  const longUrl = `https://kadolink.vercel.app/${"raka-nadia-".repeat(4).slice(0, 39)}x`;
  for (const shape of QR_SHAPES) {
    for (const style of ["square", "rounded", "dots"] as const) {
      it(`${shape} / ${style}`, async () => {
        const config: QrConfig = { ...DEFAULT_QR_CONFIG, shape, style };
        expect(await scan(config)).toBe(URL_);
        expect(await scan({ ...config, logo: false, frame: "none" }, { background: "#1e1e1e" })).toBe(URL_);
        expect(await scan(config, { px: 420, rotate: 12 })).toBe(URL_);
        expect(await scan(config, { url: longUrl })).toBe(longUrl);
      });
    }
  }

  it("desain lama tanpa bentuk tetap persegi", () => {
    const old = { style: "dots", fg: "#7a1f3d", bg: "#fff4e6", frame: "none", label: "Halo", logo: false };
    expect(parseQrConfig(old)).toEqual({ ...old, shape: "square" });
  });
});
