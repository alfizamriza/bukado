import QRCode from "qrcode";
import { z } from "zod";
import { buildDoodleSvg, canDoodle } from "./qr-doodle";
import { distanceToEdge, insidePolygon, QR_SHAPES, shapeAroundUnitSquare, type Point } from "./qr-shapes";

/*
 * QR link hadiah sebagai SVG (murni; klien & server). QR persegi memakai quiet
 * zone 4 modul; bingkai & label digambar di luarnya. Bentuk lain (hati, bintang, …)
 * berisi QR utuh dengan quiet zone 2 modul, lalu modul hiasan sampai ke tepi bentuk.
 */

const HEX = /^#[0-9a-fA-F]{6}$/;

export const qrConfigSchema = z
  .object({
    /** Bentuk luar. Desain lama tidak punya nilai ini dan tetap persegi. */
    shape: z.enum(QR_SHAPES).default("square"),
    style: z.enum(["square", "rounded", "dots"]).default("rounded"),
    fg: z.string().regex(HEX).default("#2b1d5c"),
    bg: z.string().regex(HEX).default("#ffffff"),
    frame: z.enum(["none", "card"]).default("card"),
    label: z.string().trim().max(32).default("Scan, buka, senyum"),
    logo: z.boolean().default(true),
    /** Gaya Coretan. Bila ada, bentuk, gaya titik, bingkai, dan logo tidak dipakai. */
    doodle: z
      .object({
        says: z.string().trim().max(24),
        seed: z.number().int().min(0).max(999_999),
        /** Warna isi gambar. */
        tint: z.string().regex(HEX),
      })
      .strict()
      .optional(),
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

/** Kontras terendah antara garis QR dan semua warna di belakangnya. */
export function qrContrast(config: QrConfig): number {
  const paper = contrastRatio(config.fg, config.bg);
  return config.doodle ? Math.min(paper, contrastRatio(config.fg, config.doodle.tint)) : paper;
}

const QUIET = 4;
/** Ruang kosong antara QR dan modul hiasan pada bentuk selain persegi. */
const SHAPE_QUIET = 2;

/** Angka acak deterministik dari teks, supaya hiasan tidak berubah tiap render. */
function seededRandom(text: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/** Modul hiasan sebagai satu <path> ringkas, mengikuti gaya titik QR. */
function fillerSvg(cells: Point[], style: QrConfig["style"], fg: string): string {
  if (style === "square") return `<path d="${cells.map(([x, y]) => `M${x} ${y}h10v10h-10z`).join("")}"/>`;
  if (style === "dots") return `<path fill="none" stroke="${fg}" stroke-width="10" stroke-linecap="round" d="${cells.map(([x, y]) => `M${x + 5} ${y + 5}h0`).join("")}"/>`;
  return `<path stroke="${fg}" stroke-width="7" stroke-linejoin="round" d="${cells.map(([x, y]) => `M${x + 3.5} ${y + 3.5}h3v3h-3z`).join("")}"/>`;
}

/** Ukuran dan posisi bentuk supaya QR + quiet zone muat utuh di dalamnya. */
function placeShape(shape: Exclude<QrConfig["shape"], "square">, n: number, cell: number) {
  const half = (n / 2 + SHAPE_QUIET) * cell;
  const unit = shapeAroundUnitSquare(shape);
  const margin = 4;
  const minX = Math.min(...unit.map((p) => p[0])) * half - margin;
  const minY = Math.min(...unit.map((p) => p[1])) * half - margin;
  const points = unit.map(([x, y]): Point => [x * half - minX, y * half - minY]);
  return {
    points,
    width: Math.ceil(Math.max(...points.map((p) => p[0])) + margin),
    height: Math.ceil(Math.max(...points.map((p) => p[1])) + margin),
    ox: Math.round(-minX - (n / 2) * cell),
    oy: Math.round(-minY - (n / 2) * cell),
  };
}

/** SVG lengkap (string). `px` = lebar keluaran. */
export function buildQrSvg(text: string, config: QrConfig, px = 512): string {
  if (config.doodle && canDoodle(text)) return buildDoodleSvg(text, { ...config.doodle, fg: config.fg, bg: config.bg }, px);
  // Logo menutup bagian tengah → koreksi galat tertinggi (H, ~30%).
  const qr = QRCode.create(text, { errorCorrectionLevel: config.logo ? "H" : "M" });
  const n = qr.modules.size;
  const dark = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && qr.modules.get(y, x) === 1;

  const cell = 10;
  const qrSize = (n + QUIET * 2) * cell;
  const pad = config.frame === "card" ? 28 : 0;
  const labelH = config.frame === "card" && config.label ? 64 : 0;
  const outline = config.shape === "square" ? null : placeShape(config.shape, n, cell);
  const width = outline ? outline.width : qrSize + pad * 2;
  const height = outline ? outline.height + labelH : qrSize + pad * 2 + labelH;
  const ox = outline ? outline.ox : pad + QUIET * cell;
  const oy = outline ? outline.oy : pad + QUIET * cell;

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
      else if (config.style === "rounded") parts.push(`<rect x="${px0}" y="${py0}" width="${cell}" height="${cell}" rx="${cell * 0.35}"/>`);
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

  const label = (y: number) =>
    `<text x="${width / 2}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="700" fill="${config.fg}">${escapeXml(config.label)}</text>`;

  let filler = "";
  let shapeFrame = "";
  if (outline) {
    const random = seededRandom(text);
    const cells: Point[] = [];
    for (let y = oy % cell; y < outline.height; y += cell) {
      for (let x = ox % cell; x < outline.width; x += cell) {
        const mx = Math.round((x - ox) / cell);
        const my = Math.round((y - oy) / cell);
        const nearQr = mx >= -SHAPE_QUIET && my >= -SHAPE_QUIET && mx < n + SHAPE_QUIET && my < n + SHAPE_QUIET;
        if (nearQr || random() < 0.5) continue;
        const [cx, cy] = [x + cell / 2, y + cell / 2];
        if (insidePolygon(outline.points, cx, cy) && distanceToEdge(outline.points, cx, cy) > cell * 1.6) cells.push([x, y]);
      }
    }
    filler = fillerSvg(cells, config.style, config.fg);
    const d = `M${outline.points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
    const stroke = config.frame === "card" ? ` stroke="${config.fg}" stroke-width="5" stroke-linejoin="round"` : "";
    // Tulisan diberi alas sendiri karena area di luar bentuk transparan.
    const labelW = Math.min(width - 8, config.label.length * 18 + 48);
    shapeFrame =
      `<path d="${d}" fill="${config.bg}"${stroke}/>` +
      (labelH ? `<rect x="${(width - labelW) / 2}" y="${height - 54}" width="${labelW}" height="50" rx="25" fill="${config.bg}"/>${label(height - 28)}` : "");
  }

  const frame = outline
    ? shapeFrame
    : config.frame === "card"
      ? `<rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="36" fill="${config.bg}" stroke="${config.fg}" stroke-width="4"/>` +
        (labelH ? label(qrSize + pad * 2 + labelH / 2 - 6) : "")
      : `<rect width="${width}" height="${height}" fill="${config.bg}"/>`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${px}" height="${Math.round((px * height) / width)}" role="img" aria-label="Kode QR">` +
    frame +
    `<g fill="${config.fg}">${filler}${parts.join("")}${finderSvg}</g>` +
    logoSvg +
    `</svg>`
  );
}
