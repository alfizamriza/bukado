import jsQR from "jsqr";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { buildQrSvg, DEFAULT_QR_CONFIG, type QrConfig } from "@/lib/qr";

const URL_ = "https://kadolink.vercel.app/raka-nadia";

async function scan(config: QrConfig): Promise<string | null> {
  const svg = buildQrSvg(URL_, config, 600);
  const { data, info } = await sharp(Buffer.from(svg)).flatten({ background: "#ffffff" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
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
