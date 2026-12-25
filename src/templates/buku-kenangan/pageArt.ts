/*
 * Gambar halaman buku kenangan ke <canvas> 2D. Hasilnya dipakai dua kali:
 * sebagai tekstur Three.js (buku 3D) dan sebagai gambar biasa (mode datar),
 * jadi tampilan kedua mode identik.
 */

export const PAGE_W = 768;
export const PAGE_H = 1000;

export type Face =
  | { kind: "cover"; title: string; sub: string; to: string }
  | { kind: "note"; heading: string; text: string; sign?: string }
  | { kind: "photo"; src: string; caption: string; date: string; idx: number }
  | { kind: "blank" }
  | { kind: "back"; from: string };

export type Ink = { cover: string; coverInk: string; paper: string; ink: string; accent: string; primary: string };
export type Fonts = { hand: string; body: string };

/** Bilangan semu-acak tetap per indeks. */
const rnd = (n: number) => {
  const x = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();
function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  let p = imageCache.get(src);
  if (!p) {
    p = new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous"; // wajib agar canvas tetap bisa jadi tekstur WebGL
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    imageCache.set(src, p);
  }
  return p;
}

/** Ambil nama keluarga font dari CSS variable next/font (mis. --tf-caveat). */
export function resolveFonts(el: Element, hand: string, body: string): Fonts {
  const cs = getComputedStyle(el);
  const pick = (v: string, fb: string) => cs.getPropertyValue(v).trim() || fb;
  return { hand: pick(hand, "cursive"), body: pick(body, "system-ui, sans-serif") };
}

let spineRight = false;

function paper(x: CanvasRenderingContext2D, color: string, seed: number) {
  x.fillStyle = color;
  x.fillRect(0, 0, PAGE_W, PAGE_H);
  // Serat kertas halus.
  x.globalAlpha = 0.05;
  for (let i = 0; i < 1400; i++) {
    x.fillStyle = rnd(seed + i) > 0.5 ? "#000" : "#fff";
    x.fillRect(rnd(seed + i * 3) * PAGE_W, rnd(seed + i * 7) * PAGE_H, 2, 2);
  }
  x.globalAlpha = 1;
  // Bayangan lipatan ke arah jilid (halaman kanan: jilid di kiri; halaman kiri: di kanan).
  const x0 = spineRight ? PAGE_W : 0;
  const g = x.createLinearGradient(x0, 0, spineRight ? PAGE_W - 90 : 90, 0);
  g.addColorStop(0, "rgba(0,0,0,.18)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(spineRight ? PAGE_W - 90 : 0, 0, 90, PAGE_H);
}

function wrap(x: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = [];
  for (const para of text.split(/\n/)) {
    let line = "";
    for (const w of para.split(/\s+/)) {
      const t = line ? `${line} ${w}` : w;
      if (x.measureText(t).width > maxW && line) {
        lines.push(line);
        line = w;
      } else line = t;
    }
    lines.push(line);
  }
  return lines;
}

function star(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  x.save();
  x.translate(cx, cy);
  x.fillStyle = color;
  x.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  x.closePath();
  x.fill();
  x.restore();
}

function heart(x: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string) {
  x.save();
  x.translate(cx, cy);
  x.scale(s / 24, s / 24);
  x.fillStyle = color;
  x.fill(new Path2D("M0 9C-17-2-10-15 0-7c10-8 17 5 0 16z"));
  x.restore();
}

function tape(x: CanvasRenderingContext2D, cx: number, cy: number, rot: number, color: string) {
  x.save();
  x.translate(cx, cy);
  x.rotate(rot);
  x.globalAlpha = 0.75;
  x.fillStyle = color;
  x.fillRect(-70, -20, 140, 40);
  x.globalAlpha = 1;
  x.restore();
}

/** Ilustrasi pengganti foto yang belum diunggah. */
function placeholder(x: CanvasRenderingContext2D, w: number, h: number, i: number) {
  const sets = [
    ["#ffc08f", "#ff8a8a", "#ffe08a", "#7aa874"],
    ["#bfe3f0", "#f6d8c8", "#fff2b0", "#8fb98a"],
    ["#1f2a55", "#5b4a8a", "#f6f1d0", "#2b3a4a"],
    ["#f8b7a0", "#b77cc0", "#ffd7a0", "#6d6a8f"],
    ["#8fd3e8", "#f7d9b8", "#fff4c8", "#5fb2c4"],
  ];
  const [a, b, sun, hill] = sets[i % sets.length]!;
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, a!);
  g.addColorStop(1, b!);
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  x.fillStyle = sun!;
  x.beginPath();
  x.arc(w * (0.3 + rnd(i) * 0.4), h * 0.36, w * 0.12, 0, 7);
  x.fill();
  x.fillStyle = hill!;
  x.beginPath();
  x.moveTo(0, h * 0.72);
  x.quadraticCurveTo(w * 0.3, h * 0.58, w * 0.55, h * 0.7);
  x.quadraticCurveTo(w * 0.8, h * 0.8, w, h * 0.66);
  x.lineTo(w, h);
  x.lineTo(0, h);
  x.fill();
  // Dua sosok bergandengan.
  x.fillStyle = "rgba(40,24,32,.85)";
  for (const dx of [-0.05, 0.05]) {
    x.beginPath();
    x.arc(w * (0.5 + dx), h * 0.66, w * 0.03, 0, 7);
    x.fill();
    x.fillRect(w * (0.5 + dx) - w * 0.028, h * 0.69, w * 0.056, h * 0.12);
  }
  heart(x, w * 0.5, h * 0.62, w * 0.05, "#e0335a");
}

function cover(x: CanvasRenderingContext2D, f: Extract<Face, { kind: "cover" }>, ink: Ink, fonts: Fonts) {
  // Kain beludru bertekstur.
  x.fillStyle = ink.cover;
  x.fillRect(0, 0, PAGE_W, PAGE_H);
  x.globalAlpha = 0.08;
  for (let i = 0; i < 2600; i++) {
    x.fillStyle = rnd(i) > 0.5 ? "#000" : "#fff";
    x.fillRect(rnd(i * 5) * PAGE_W, rnd(i * 11) * PAGE_H, 3, 1.5);
  }
  x.globalAlpha = 1;
  // Kerutan kertas.
  x.strokeStyle = "rgba(255,255,255,.07)";
  x.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    x.beginPath();
    x.moveTo(rnd(i + 50) * PAGE_W, rnd(i + 70) * PAGE_H);
    x.lineTo(rnd(i + 90) * PAGE_W, rnd(i + 110) * PAGE_H);
    x.stroke();
  }
  // Label kertas sobek.
  x.save();
  x.translate(PAGE_W / 2, PAGE_H * 0.4);
  x.rotate(-0.03);
  x.shadowColor = "rgba(0,0,0,.35)";
  x.shadowBlur = 22;
  x.shadowOffsetY = 8;
  x.fillStyle = ink.paper;
  x.beginPath();
  const lw = 560;
  const lh = 330;
  x.moveTo(-lw / 2, -lh / 2);
  for (let i = 0; i <= 20; i++) x.lineTo(-lw / 2 + (lw * i) / 20, -lh / 2 + (i % 2 ? 6 : -4));
  for (let i = 0; i <= 20; i++) x.lineTo(lw / 2 - (lw * i) / 20, lh / 2 + (i % 2 ? -6 : 5));
  x.closePath();
  x.fill();
  x.shadowColor = "transparent";
  x.fillStyle = ink.ink;
  x.textAlign = "center";
  x.font = `500 38px ${fonts.body}`;
  x.globalAlpha = 0.7;
  x.fillText(`— ${f.sub || "sepucuk surat cinta"} —`, 0, -90);
  x.globalAlpha = 1;
  x.fillStyle = ink.cover;
  let size = 150;
  x.font = `700 ${size}px ${fonts.hand}`;
  while (x.measureText(f.title).width > lw - 60 && size > 60) {
    size -= 6;
    x.font = `700 ${size}px ${fonts.hand}`;
  }
  x.fillText(f.title || "untukmu", 0, 50);
  if (f.to) {
    x.font = `500 40px ${fonts.hand}`;
    x.fillStyle = ink.ink;
    x.fillText(`untuk ${f.to}`, 0, 120);
  }
  x.restore();
  // Bibir & bintang dekorasi.
  for (let i = 0; i < 3; i++) heart(x, 560 + i * 34, 760 + i * 46, 46, ink.accent);
  star(x, 120, 120, 26, ink.paper);
  star(x, 660, 90, 16, ink.paper);
  star(x, 110, 880, 20, ink.primary);
  x.font = `500 28px ${fonts.body}`;
  x.fillStyle = ink.paper;
  x.globalAlpha = 0.6;
  x.textAlign = "left";
  x.fillText("vol. 01", 70, PAGE_H - 50);
  x.globalAlpha = 1;
}

function note(x: CanvasRenderingContext2D, f: Extract<Face, { kind: "note" }>, ink: Ink, fonts: Fonts, seed: number) {
  paper(x, ink.paper, seed);
  // Garis buku tulis.
  x.strokeStyle = "rgba(60,90,140,.16)";
  x.lineWidth = 2;
  for (let y = 250; y < PAGE_H - 80; y += 62) {
    x.beginPath();
    x.moveTo(90, y);
    x.lineTo(PAGE_W - 60, y);
    x.stroke();
  }
  x.fillStyle = ink.cover;
  x.textAlign = "left";
  x.font = `700 78px ${fonts.hand}`;
  x.fillText(f.heading, 110, 190);
  x.fillStyle = ink.ink;
  x.font = `500 50px ${fonts.hand}`;
  wrap(x, f.text, PAGE_W - 200)
    .slice(0, 11)
    .forEach((l, i) => x.fillText(l, 110, 290 + i * 62));
  if (f.sign) {
    x.textAlign = "right";
    x.font = `700 56px ${fonts.hand}`;
    x.fillStyle = ink.cover;
    x.fillText(`— ${f.sign}`, PAGE_W - 90, PAGE_H - 110);
  }
  heart(x, PAGE_W - 120, 150, 54, ink.accent);
  star(x, PAGE_W - 190, 110, 16, ink.primary);
}

async function photo(x: CanvasRenderingContext2D, f: Extract<Face, { kind: "photo" }>, ink: Ink, fonts: Fonts) {
  paper(x, ink.paper, 100 + f.idx * 13);
  // Coretan latar: lingkaran tanggal & bintang.
  star(x, 90 + rnd(f.idx) * 80, 90, 20, ink.primary);
  star(x, PAGE_W - 90, PAGE_H - 120 - rnd(f.idx + 3) * 60, 26, ink.accent);
  // Polaroid miring.
  const rot = (rnd(f.idx + 9) - 0.5) * 0.12;
  const fw = 560;
  const fh = 700;
  x.save();
  x.translate(PAGE_W / 2 + 10, 470);
  x.rotate(rot);
  x.shadowColor = "rgba(0,0,0,.28)";
  x.shadowBlur = 26;
  x.shadowOffsetY = 10;
  x.fillStyle = "#fffdf8";
  x.fillRect(-fw / 2, -fh / 2, fw, fh);
  x.shadowColor = "transparent";
  const pw = fw - 56;
  const ph = pw * 1.15;
  x.save();
  x.translate(-pw / 2, -fh / 2 + 28);
  x.beginPath();
  x.rect(0, 0, pw, ph);
  x.clip();
  const img = await loadImage(f.src);
  if (img) {
    const s = Math.max(pw / img.width, ph / img.height);
    const w = img.width * s;
    const h = img.height * s;
    x.drawImage(img, (pw - w) / 2, (ph - h) / 2, w, h);
  } else placeholder(x, pw, ph, f.idx);
  x.restore();
  x.fillStyle = ink.ink;
  x.textAlign = "center";
  let size = 54;
  x.font = `700 ${size}px ${fonts.hand}`;
  while (x.measureText(f.caption).width > pw && size > 30) {
    size -= 4;
    x.font = `700 ${size}px ${fonts.hand}`;
  }
  x.fillText(f.caption, 0, fh / 2 - 46);
  x.restore();
  tape(x, PAGE_W / 2 - 160, 140, -0.5, ink.primary);
  tape(x, PAGE_W / 2 + 190, 150, 0.45, ink.accent);
  if (f.date) {
    x.save();
    x.translate(PAGE_W - 170, PAGE_H - 70);
    x.rotate(-0.06);
    x.fillStyle = ink.cover;
    x.font = `700 40px ${fonts.hand}`;
    x.textAlign = "center";
    x.fillText(f.date, 0, 0);
    x.restore();
  }
  x.fillStyle = ink.ink;
  x.globalAlpha = 0.45;
  x.font = `600 26px ${fonts.body}`;
  x.textAlign = f.idx % 2 ? "right" : "left";
  x.fillText(String(f.idx + 1).padStart(2, "0"), f.idx % 2 ? PAGE_W - 60 : 110, 70);
  x.globalAlpha = 1;
}

function back(x: CanvasRenderingContext2D, f: Extract<Face, { kind: "back" }>, ink: Ink, fonts: Fonts) {
  x.fillStyle = ink.cover;
  x.fillRect(0, 0, PAGE_W, PAGE_H);
  x.globalAlpha = 0.08;
  for (let i = 0; i < 2600; i++) {
    x.fillStyle = rnd(i + 3) > 0.5 ? "#000" : "#fff";
    x.fillRect(rnd(i * 5 + 1) * PAGE_W, rnd(i * 11 + 2) * PAGE_H, 3, 1.5);
  }
  x.globalAlpha = 1;
  x.fillStyle = ink.paper;
  x.textAlign = "center";
  x.font = `700 64px ${fonts.hand}`;
  x.fillText("bersambung…", PAGE_W / 2, PAGE_H / 2);
  if (f.from) {
    x.font = `500 40px ${fonts.hand}`;
    x.fillText(`dengan cinta, ${f.from}`, PAGE_W / 2, PAGE_H / 2 + 70);
  }
  heart(x, PAGE_W / 2, PAGE_H / 2 - 110, 60, ink.accent);
}

/**
 * Gambar satu sisi halaman. Selalu menghasilkan canvas baru.
 * `leftPage` = sisi belakang lembar (tampil di kiri saat buku terbuka).
 */
export async function drawFace(face: Face, ink: Ink, fonts: Fonts, seed: number, leftPage = false): Promise<HTMLCanvasElement> {
  spineRight = leftPage;
  const c = document.createElement("canvas");
  c.width = PAGE_W;
  c.height = PAGE_H;
  const x = c.getContext("2d")!;
  x.textBaseline = "alphabetic";
  switch (face.kind) {
    case "cover":
      cover(x, face, ink, fonts);
      break;
    case "note":
      note(x, face, ink, fonts, seed);
      break;
    case "photo":
      await photo(x, face, ink, fonts);
      break;
    case "back":
      back(x, face, ink, fonts);
      break;
    default:
      paper(x, ink.paper, seed);
  }
  return c;
}
