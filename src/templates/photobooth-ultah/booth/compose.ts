/*
 * Susun strip photobooth (1200×3600): 4 frame 4:3 bergantian pengirim/penerima,
 * judul + tanggal di bawah, lalu coretan sketsa di atas semuanya.
 */

export const STRIP_W = 1200;
export const STRIP_H = 3600;

export type Rect = { x: number; y: number; w: number; h: number };

/** Tata letak murni strip: 4 frame 4:3 dan area judul di bawah. */
export function stripLayout(): { frames: Rect[]; caption: Rect } {
  const top = 70;
  const gap = 44;
  const captionH = 430;
  const h = Math.floor((STRIP_H - top - gap * 3 - gap - captionH) / 4);
  const w = Math.round((h * 4) / 3);
  const x = Math.round((STRIP_W - w) / 2);
  const frames = Array.from({ length: 4 }, (_, i) => ({ x, y: top + i * (h + gap), w, h }));
  const last = frames[3]!;
  const capY = last.y + last.h + gap;
  return { frames, caption: { x, y: capY, w, h: STRIP_H - capY - 20 } };
}

export type StripInput = {
  /** Foto pengirim (sudah dimuat), boleh null bila belum diunggah. */
  sender: (CanvasImageSource | null)[];
  /** Foto penerima (kanvas hasil kamera + filter). */
  receiver: (CanvasImageSource | null)[];
  title: string;
  date: string;
  /** Lapisan sketsa seukuran strip (opsional). */
  sketch?: CanvasImageSource | null;
  fonts: { hand: string; body: string };
};

const CREAM = "#f4ead8";
const INK = "#1a1414";
const MAROON = "#7a1712";
const YELLOW = "#f2b233";

function sizeOf(src: CanvasImageSource): { w: number; h: number } {
  const s = src as { videoWidth?: number; naturalWidth?: number; width?: number | SVGAnimatedLength; naturalHeight?: number; height?: number | SVGAnimatedLength };
  const w = s.naturalWidth || (typeof s.width === "number" ? s.width : 0);
  const h = s.naturalHeight || (typeof s.height === "number" ? s.height : 0);
  return { w, h };
}

function drawCover(ctx: CanvasRenderingContext2D, src: CanvasImageSource, r: Rect) {
  const { w, h } = sizeOf(src);
  if (!w || !h) return;
  const scale = Math.max(r.w / w, r.h / h);
  const sw = r.w / scale, sh = r.h / scale;
  ctx.drawImage(src, (w - sw) / 2, (h - sh) / 2, sw, sh, r.x, r.y, r.w, r.h);
}

function placeholder(ctx: CanvasRenderingContext2D, r: Rect, label: string, font: string) {
  ctx.save();
  ctx.fillStyle = "#e6d9c3";
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.strokeStyle = "#b99f86";
  ctx.lineWidth = 6;
  ctx.setLineDash([24, 18]);
  ctx.strokeRect(r.x + 20, r.y + 20, r.w - 40, r.h - 40);
  ctx.setLineDash([]);
  ctx.fillStyle = "#9a826d";
  ctx.font = `64px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2);
  ctx.restore();
}

/** Gambar strip lengkap ke kanvas baru. */
export function composeStrip(input: StripInput): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = STRIP_W;
  canvas.height = STRIP_H;
  const ctx = canvas.getContext("2d")!;
  const { frames, caption } = stripLayout();

  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, STRIP_W, STRIP_H);
  // Tepi maroon tipis ala kertas photobooth.
  ctx.strokeStyle = MAROON;
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, STRIP_W - 14, STRIP_H - 14);

  // Urutan: pengirim 1, penerima 1, pengirim 2, penerima 2.
  const order: [CanvasImageSource | null | undefined, string][] = [
    [input.sender[0], "foto pengirim"],
    [input.receiver[0], "fotomu"],
    [input.sender[1], "foto pengirim"],
    [input.receiver[1], "fotomu"],
  ];
  order.forEach(([src, label], i) => {
    const r = frames[i]!;
    ctx.fillStyle = INK;
    ctx.fillRect(r.x - 6, r.y - 6, r.w + 12, r.h + 12);
    if (src) drawCover(ctx, src, r);
    else placeholder(ctx, r, label, input.fonts.hand);
  });

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = MAROON;
  ctx.font = `bold 130px ${input.fonts.hand}`;
  const cy = caption.y + caption.h * 0.38;
  ctx.fillText(input.title || "happy birthday!", STRIP_W / 2, cy, caption.w);
  ctx.fillStyle = INK;
  ctx.font = `600 54px ${input.fonts.body}`;
  if (input.date) ctx.fillText(input.date, STRIP_W / 2, cy + 140, caption.w);
  // Bintang krayon kecil.
  ctx.strokeStyle = YELLOW;
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k * 4 * Math.PI) / 5;
    const px = caption.x + 40 + Math.cos(a) * 44, py = caption.y + 30 + Math.sin(a) * 44;
    if (k) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  if (input.sketch) ctx.drawImage(input.sketch, 0, 0, STRIP_W, STRIP_H);
  return canvas;
}

export function stripToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob gagal"))), "image/jpeg", 0.85));
}
