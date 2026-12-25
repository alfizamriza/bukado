import QRCode from "qrcode";
import { z } from "zod";

/*
 * QR link hadiah sebagai SVG (murni; klien & server). Quiet zone 4 modul
 * selalu dipertahankan; bingkai & label digambar di luarnya.
 */

const HEX = /^#[0-9a-fA-F]{6}$/;

export const qrConfigSchema = z
  .object({
    style: z.enum(["square", "rounded", "dots"]).default("rounded"),
    fg: z.string().regex(HEX).default("#2b1d5c"),
    bg: z.string().regex(HEX).default("#ffffff"),
    frame: z.enum(["none", "card"]).default("card"),
    label: z.string().trim().max(32).default("Scan, buka, senyum"),
    logo: z.boolean().default(true),
  })
  .strict();

export type QrConfig = z.infer<typeof qrConfigSchema>;

export const DEFAULT_QR_CONFIG: QrConfig = qrConfigSchema.parse({});

/** Baca qr_config dari DB; nilai tidak valid diganti default. */
export function parseQrConfig(raw: unknown): QrConfig {
  const r = qrConfigSchema.safeParse(raw && typeof raw === "object" ? raw : {});
  return r.success ? r.data : DEFAULT_QR_CONFIG;
}

function escapeXml(s: string): string {
  return s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]!);
}

/** Kontras minimum agar QR tetap terbaca (luminansi relatif WCAG). */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const QUIET = 4;

/** SVG lengkap (string). `px` = lebar keluaran. */
export function buildQrSvg(text: string, config: QrConfig, px = 512): string {
  // Logo menutup bagian tengah → koreksi galat tertinggi (H, ~30%).
  const qr = QRCode.create(text, { errorCorrectionLevel: config.logo ? "H" : "M" });
  const n = qr.modules.size;
  const dark = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && qr.modules.get(y, x) === 1;

  const cell = 10;
  const qrSize = (n + QUIET * 2) * cell;
  const pad = config.frame === "card" ? 28 : 0;
  const labelH = config.frame === "card" && config.label ? 64 : 0;
  const width = qrSize + pad * 2;
  const height = qrSize + pad * 2 + labelH;
  const ox = pad + QUIET * cell;
  const oy = pad + QUIET * cell;

  // Pola penanda (finder) digambar terpisah agar bentuknya konsisten & mudah dipindai.
  const finders = [
    [0, 0],
    [n - 7, 0],
    [0, n - 7],
  ];
  const inFinder = (x: number, y: number) => finders.some(([fx, fy]) => x >= fx! && x < fx! + 7 && y >= fy! && y < fy! + 7);

  // Area logo di tengah (dikosongkan).
  const logoModules = config.logo ? Math.ceil(n * 0.2) | 1 : 0;
  const logoStart = Math.floor((n - logoModules) / 2);
  const inLogo = (x: number, y: number) => config.logo && x >= logoStart - 1 && x < logoStart + logoModules + 1 && y >= logoStart - 1 && y < logoStart + logoModules + 1;

  const parts: string[] = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!dark(x, y) || inFinder(x, y) || inLogo(x, y)) continue;
      const px0 = ox + x * cell;
      const py0 = oy + y * cell;
      if (config.style === "dots") parts.push(`<circle cx="${px0 + cell / 2}" cy="${py0 + cell / 2}" r="${cell * 0.5}"/>`);
      else if (config.style === "rounded") parts.push(`<rect x="${px0 + 0.5}" y="${py0 + 0.5}" width="${cell - 1}" height="${cell - 1}" rx="${cell * 0.35}"/>`);
      else parts.push(`<rect x="${px0}" y="${py0}" width="${cell}" height="${cell}"/>`);
    }
  }

  const r = config.style === "square" ? 0 : cell * 1.6;
  const finderSvg = finders
    .map(([fx, fy]) => {
      const x = ox + fx! * cell;
      const y = oy + fy! * cell;
      return (
        `<rect x="${x + cell / 2}" y="${y + cell / 2}" width="${cell * 6}" height="${cell * 6}" rx="${r}" fill="none" stroke="${config.fg}" stroke-width="${cell}"/>` +
        `<rect x="${x + cell * 2}" y="${y + cell * 2}" width="${cell * 3}" height="${cell * 3}" rx="${r * 0.6}"/>`
      );
    })
    .join("");

  let logoSvg = "";
  if (config.logo) {
    const size = logoModules * cell;
    const lx = ox + logoStart * cell;
    const ly = oy + logoStart * cell;
    const s = size / 24; // ikon kado 24×24
    logoSvg =
      `<g transform="translate(${lx} ${ly}) scale(${s})">` +
      `<rect x="0" y="0" width="24" height="24" rx="6" fill="${config.bg}"/>` +
      `<rect x="3" y="9" width="18" height="12" rx="2" fill="#ff7a8a"/>` +
      `<rect x="2" y="6" width="20" height="4.5" rx="1.5" fill="#7c5cff"/>` +
      `<rect x="10.5" y="6" width="3" height="15" fill="#ffd166"/>` +
      `<path d="M12 6c-2-3.5-6-3.5-6-1s4 1 6 1zm0 0c2-3.5 6-3.5 6-1s-4 1-6 1z" fill="#ffd166"/>` +
      `</g>`;
  }

  const frame =
    config.frame === "card"
      ? `<rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="36" fill="${config.bg}" stroke="${config.fg}" stroke-width="4"/>` +
        (labelH
          ? `<text x="${width / 2}" y="${qrSize + pad * 2 + labelH / 2 - 6}" text-anchor="middle" dominant-baseline="middle" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="700" fill="${config.fg}">${escapeXml(config.label)}</text>`
          : "")
      : `<rect width="${width}" height="${height}" fill="${config.bg}"/>`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${px}" height="${Math.round((px * height) / width)}" role="img" aria-label="Kode QR">` +
    frame +
    `<g fill="${config.fg}">${parts.join("")}${finderSvg}</g>` +
    logoSvg +
    `</svg>`
  );
}
