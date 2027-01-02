/*
 * Gambar untuk QR gaya Coretan (murni): huruf satu garis dan ikon kado, semuanya
 * buatan Bukado. Satuan koordinat = satu modul QR; tebal garis juga satu modul.
 *
 * Perintah jalur: M/L/C seperti SVG (absolut), `O cx cy rx ry` elips,
 * `A cx cy rx ry dari sampai` busur dalam derajat (L sesudahnya menyambung),
 * `F cx cy r a k` bunga berkelopak k.
 */

export type Pt = readonly [number, number];
export type Line = Pt[];
/** Isi bentuk: garis saja, diisi warna muda, atau diisi tinta. */
export type Fill = "none" | "tint" | "ink";
export type Drawing = { fill: Fill; lines: Line[] }[];

const ARGS: Record<string, number> = { M: 2, L: 2, C: 6, O: 4, A: 6, F: 5 };

function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number): Line {
  const steps = Math.max(4, Math.ceil(Math.abs(to - from) / 18));
  return Array.from({ length: steps + 1 }, (_, i): Pt => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
}

/** Jalur menjadi garis patah-patah pendek. */
export function flatten(path: string): Line[] {
  const t = path.trim().split(/\s+/);
  const lines: Line[] = [];
  let line: Line = [];
  for (let i = 0; i < t.length; ) {
    const cmd = t[i++]!;
    const count = ARGS[cmd];
    if (!count) throw new Error(`Perintah gambar tidak dikenal: ${cmd}`);
    const n = t.slice(i, i + count).map(Number);
    if (n.length < count || n.some(Number.isNaN)) throw new Error(`Angka gambar tidak lengkap: ${path}`);
    i += count;
    const [a, b, c, d, e, f] = n as [number, number, number, number, number, number];
    if (cmd === "L") {
      line.push([a, b]);
      continue;
    }
    if (cmd === "C") {
      const [x, y] = line.at(-1)!;
      for (let k = 1; k <= 8; k++) {
        const u = k / 8;
        const v = 1 - u;
        line.push([v ** 3 * x + 3 * v * v * u * a + 3 * v * u * u * c + u ** 3 * e, v ** 3 * y + 3 * v * v * u * b + 3 * v * u * u * d + u ** 3 * f]);
      }
      continue;
    }
    if (cmd === "M") line = [[a, b]];
    else if (cmd === "O") line = arc(a, b, c, d, 0, 360);
    else if (cmd === "A") line = arc(a, b, c, d, e, f);
    else
      line = Array.from({ length: 65 }, (_, k): Pt => {
        const u = (k / 64) * Math.PI * 2;
        const r = c + d * Math.cos(e * u);
        return [a + r * Math.cos(u), b + r * Math.sin(u)];
      });
    lines.push(line);
  }
  return lines;
}

/*
 * Huruf: kapital 0–7, huruf kecil mulai 3, ekor sampai 9. Batang tegak memakai
 * angka bulat supaya jatuh tepat di tengah modul dan garisnya bersih.
 */

const O_ = "O 1.5 5 1.5 2";
const N_ = "A 1.5 4.5 1.5 1.5 -180 0 L 3 7";
const P_ = "M 0 7 L 0 0 L 1.5 0 C 4.8 0 4.8 4 1.5 4 L 0 4";

const GLYPHS: Record<string, [width: number, path: string]> = {
  a: [3, `${O_} M 3 3 L 3 7`],
  b: [3, `M 0 0 L 0 7 ${O_}`],
  c: [3, "A 1.7 5 1.7 2 -45 -315"],
  d: [3, `${O_} M 3 0 L 3 7`],
  e: [3, "M 0 5 L 3 5 A 1.5 5 1.5 2 0 -305"],
  f: [3, "A 2.2 1.3 1.2 1.3 -30 -180 L 1 7 M 0 3 L 3 3"],
  g: [3, `${O_} M 3 3 L 3 7.5 A 1.5 7.5 1.5 1.5 0 140`],
  h: [3, `M 0 0 L 0 7 ${N_}`],
  i: [0, "M 0 3 L 0 7 M 0 1 L 0 1.01"],
  j: [1, "M 1 3 L 1 8 A 0 8 1 1 0 100 M 1 1 L 1 1.01"],
  k: [3, "M 0 0 L 0 7 M 3 3 L 0.2 5 L 3 7"],
  l: [0, "M 0 0 L 0 7"],
  m: [6, `M 0 3 L 0 7 ${N_} A 4.5 4.5 1.5 1.5 -180 0 L 6 7`],
  n: [3, `M 0 3 L 0 7 ${N_}`],
  o: [3, O_],
  p: [3, `M 0 3 L 0 9 ${O_}`],
  q: [3, `${O_} M 3 3 L 3 9`],
  r: [3, "M 0 3 L 0 7 A 1.6 4.6 1.6 1.6 -180 -45"],
  s: [3, "M 3 3.5 C 2.4 2.8 0 2.7 0 4 C 0 5.3 3 4.7 3 6 C 3 7.3 0.6 7.2 0 6.5"],
  t: [3, "M 1 1 L 1 5.8 A 2.2 5.8 1.2 1.2 180 70 M 0 3 L 3 3"],
  u: [3, "M 0 3 L 0 5.5 A 1.5 5.5 1.5 1.5 180 0 M 3 3 L 3 7"],
  v: [4, "M 0 3 L 2 7 L 4 3"],
  w: [6, "M 0 3 L 1.5 7 L 3 4 L 4.5 7 L 6 3"],
  x: [3, "M 0 3 L 3 7 M 3 3 L 0 7"],
  y: [3, "M 0 3 L 0 5.5 A 1.5 5.5 1.5 1.5 180 0 M 3 3 L 3 7.5 A 1.5 7.5 1.5 1.5 0 140"],
  z: [3, "M 0 3 L 3 3 L 0 7 L 3 7"],
  A: [4, "M 0 7 L 2 0 L 4 7 M 1 5 L 3 5"],
  B: [3, "M 0 0 L 0 7 M 0 0 L 1 0 C 3.7 0 3.7 3.4 1 3.4 L 0 3.4 M 1 3.4 C 4 3.4 4 7 1 7 L 0 7"],
  C: [4, "A 2.2 3.5 2.2 3.5 -45 -315"],
  D: [4, "M 0 0 L 0 7 L 1 7 C 5 7 5 0 1 0 L 0 0"],
  E: [3, "M 3 0 L 0 0 L 0 7 L 3 7 M 0 3 L 3 3"],
  F: [3, "M 3 0 L 0 0 L 0 7 M 0 3 L 3 3"],
  G: [4, "A 2 3.5 2 3.5 -50 -350 L 2.5 4"],
  H: [4, "M 0 0 L 0 7 M 4 0 L 4 7 M 0 3 L 4 3"],
  I: [0, "M 0 0 L 0 7"],
  J: [3, "M 3 0 L 3 5.5 A 1.5 5.5 1.5 1.5 0 170"],
  K: [4, "M 0 0 L 0 7 M 4 0 L 0.2 4 L 4 7"],
  L: [3, "M 0 0 L 0 7 L 3 7"],
  M: [6, "M 0 7 L 0 0 L 3 4 L 6 0 L 6 7"],
  N: [4, "M 0 7 L 0 0 L 4 7 L 4 0"],
  O: [4, "O 2 3.5 2 3.5"],
  P: [4, P_],
  Q: [4, "O 2 3.5 2 3.5 M 2.6 5.2 L 4.4 7.4"],
  R: [4, `${P_} M 1.6 4 L 4 7`],
  S: [4, "M 4 1 C 3 -0.5 0 -0.4 0 1.8 C 0 4 4 3 4 5.2 C 4 7.4 1 7.5 0 6"],
  T: [4, "M 0 0 L 4 0 M 2 0 L 2 7"],
  U: [4, "M 0 0 L 0 5 A 2 5 2 2 180 0 L 4 0"],
  V: [4, "M 0 0 L 2 7 L 4 0"],
  W: [6, "M 0 0 L 1.5 7 L 3 2 L 4.5 7 L 6 0"],
  X: [4, "M 0 0 L 4 7 M 4 0 L 0 7"],
  Y: [4, "M 0 0 L 2 3.4 L 4 0 M 2 3.4 L 2 7"],
  Z: [4, "M 0 0 L 4 0 L 0 7 L 4 7"],
  "0": [4, "O 2 3.5 2 3.5 M 2 3.5 L 2 3.51"],
  "1": [2, "M 0 1.6 L 2 0 L 2 7"],
  "2": [4, "M 0 1.6 C 0.4 -0.6 4 -0.5 4 2 C 4 4 1 5 0 7 L 4 7"],
  "3": [4, "M 0 1 C 1 -0.5 3.7 -0.2 3.7 1.7 C 3.7 3.2 2 3.3 1.4 3.3 C 2.8 3.3 4 3.8 4 5.1 C 4 7.5 0.8 7.5 0 6"],
  "4": [4, "M 3 7 L 3 0 L 0 5 L 4 5"],
  "5": [4, "M 4 0 L 0 0 L 0 3 C 1.6 2.3 4 2.7 4 4.8 C 4 7.5 0.8 7.5 0 6"],
  "6": [4, "M 3.4 0 C 1 1 0 3 0 5 O 2 5 2 2"],
  "7": [4, "M 0 0 L 4 0 L 1.4 7"],
  "8": [4, "O 2 1.6 1.7 1.6 O 2 5.1 2 1.9"],
  "9": [4, "O 2 2 2 2 M 4 2 C 4 4 3 6 0.8 7"],
  "!": [0, "M 0 0 L 0 4.4 M 0 7 L 0 7.01"],
  "?": [3, "M 0 1.4 C 0.4 -0.6 3 -0.4 3 1.8 C 3 3.2 1.5 3.2 1.5 4.6 M 1.5 7 L 1.5 7.01"],
  ".": [0, "M 0 7 L 0 7.01"],
  ",": [1, "M 0.6 7 L 0 8.3"],
  ":": [0, "M 0 4 L 0 4.01 M 0 7 L 0 7.01"],
  "'": [0, "M 0 0 L 0 1.4"],
  "-": [3, "M 0 5 L 3 5"],
  "+": [4, "M 2 3 L 2 7 M 0 5 L 4 5"],
  "&": [4, "M 4 7 L 0.8 2.4 C -0.2 0 3.2 -0.6 2.8 1.6 C 2.4 3 0 3.6 0 5.2 C 0 7.6 3.6 7.4 4 4.4"],
  "♥": [6, "M 3 7 C -1.8 4 -0.4 0.4 3 2.4 C 6.4 0.4 7.8 4 3 7"],
  " ": [1, ""],
};

const GAP = 2;

/** Sederhanakan teks ke huruf yang ada: aksen dilepas, tanda kutip dan hati diseragamkan, sisanya dibuang. */
export function drawableText(text: string): string {
  return [...text.normalize("NFD").replace(/[\u2018\u2019`]/g, "'").replace(/[\u2013\u2014]/g, "-").replace(/[❤💕💖💗💙💛💜🧡💚🤍🖤]/gu, "♥")]
    .filter((c) => c in GLYPHS)
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

export function textWidth(text: string): number {
  return [...text].reduce((w, c) => w + GLYPHS[c]![0] + GAP, 0) - GAP;
}

export function drawText(text: string, x: number, top: number, scale: number): Drawing {
  const out: Drawing = [];
  let at = x;
  for (const c of text) {
    const [w, path] = GLYPHS[c]!;
    const lines = path ? flatten(path).map((l) => l.map(([px, py]): Pt => [at + px * scale, top + py * scale])) : [];
    if (lines.length) out.push({ fill: c === "♥" ? "ink" : "none", lines });
    at += (w + GAP) * scale;
  }
  return out;
}

/* ---------- Ikon: pusat (0,0); sel selebar ±5.5 ---------- */

type Icon = [Fill, string][];
const mirror = (path: string) =>
  path
    .split(/(?=[A-Z])/)
    .map((part) => {
      const [cmd, ...n] = part.trim().split(/\s+/);
      if (cmd === "O") return [cmd, -Number(n[0]), ...n.slice(1)].join(" ");
      return [cmd, ...n.map((v, i) => (i % 2 ? v : -Number(v)))].join(" ");
    })
    .join(" ");
const both = (fill: Fill, path: string): Icon => [
  [fill, path],
  [fill, mirror(path)],
];
const BOX = "M -4 -4 L 4 -4 L 4 4 L -4 4 L -4 -4";

/** Ikon yang membingkai kotak penyelaras QR (5×5 di tengah), jadi tengahnya harus kosong. */
export const FRAMES: Record<string, Icon> = {
  kado: [...both("tint", "M 0 -4 C -0.6 -6.6 -4.4 -7 -3.6 -4"), ["tint", BOX], ["none", "M -5 -4 L 5 -4"]],
  rumah: [["tint", "M -4 -3 L 0 -5.8 L 4 -3 L 4 4 L -4 4 L -4 -3"], ["none", "M -5 -2.2 L 0 -5.8 L 5 -2.2"]],
  jam: [...both("ink", "O -3.7 -4 0.8 0.8"), ["tint", "O 0 0 4.1 4.1"], ...both("none", "M -3 3.4 L -4 5")],
  kamera: [["tint", "M -2 -4 L -1.3 -5.3 L 1.3 -5.3 L 2 -4"], ["tint", "M -5 -4 L 5 -4 L 5 4 L -5 4 L -5 -4"]],
  balon: [["tint", "O 0 0 4.1 4.1"], ["none", "M 0 4 C 1.2 4.6 -1 4.8 0.2 5.4"]],
  tas: [["none", "A 0 -4 2 1.7 -180 0"], ["tint", BOX]],
  bunga: [["tint", "F 0 0 4.45 0.55 8"]],
  robot: [["none", "M 0 -4 L 0 -5.4"], ["tint", BOX], ...both("none", "M -2 4 L -2 5"), ...both("none", "M -5.2 -1 L -5.2 1")],
};

export const ICONS: Record<string, Icon> = {
  hati: [["tint", "M 0 4.2 C -6.6 -0.2 -4.4 -5.8 0 -2.2 C 4.4 -5.8 6.6 -0.2 0 4.2"]],
  surat: [["tint", "M -4 -3 L 4 -3 L 4 3 L -4 3 L -4 -3"], ["none", "M -4 -3 L 0 0.6 L 4 -3"]],
  bintang: [["tint", "M 0 -4.6 L 1.4 -1.7 L 4.5 -1.3 L 2.2 0.9 L 2.8 4 L 0 2.5 L -2.8 4 L -2.2 0.9 L -4.5 -1.3 L -1.4 -1.7 L 0 -4.6"]],
  mangkuk: [["none", "M 0 -4.6 L 0 -4.5"], ["none", "M -3 0 L -2 4 L 2 4 L 3 0"], ["tint", "M -4 0 C -5 -2.6 -2.5 -3 -2 -2.4 C -1.6 -4.2 1.6 -4.2 2 -2.4 C 2.5 -3 5 -2.6 4 0 L -4 0"]],
  kue: [
    ["tint", "M -4 -1 L 4 -1 L 4 4 L -4 4 L -4 -1"],
    ["none", "M -4 1 C -3 2.4 -1.8 2.4 -1.3 1 C -0.6 2.4 0.6 2.4 1.3 1 C 1.8 2.4 3 2.4 4 1"],
    ["none", "M 0 -1 L 0 -2.6 M 0 -4.6 L 0 -4.59"],
    ...both("none", "M -3 -1 L -3 -2.6"),
    ...both("none", "M -3 -4.6 L -3 -4.59"),
  ],
  kucing: [
    ["tint", "M -4 -4.4 L -1.7 -3 L 1.7 -3 L 4 -4.4 C 5.2 1 3.2 4 0 4 C -3.2 4 -5.2 1 -4 -4.4"],
    ...both("none", "M -2 -1 L -2 -0.99"),
    ["none", "M -1.4 1 L 0 1.8 L 1.4 1"],
  ],
  tulip: [
    ["none", "M 0 0 L 0 4"],
    ["tint", "M 0 4 C 0.8 1.8 2.6 1 4 1 C 3.8 3 2 4 0 4"],
    ["tint", "M -3 -4.4 L -1.3 -2.8 L 0 -4.6 L 1.3 -2.8 L 3 -4.4 C 3.8 -0.6 1.8 0 0 0 C -1.8 0 -3.8 -0.6 -3 -4.4"],
  ],
  permen: [["tint", "O 0 -1.5 3 3"], ["none", "A 0 -1.5 1 1 200 -60"], ["none", "M 0 1.5 L 0 4.4"]],
  petir: [["ink", "M 1 -4.6 L -3.2 0.8 L -0.4 0.8 L -1.2 4.4 L 3.2 -1.2 L 0.6 -1.2 L 1 -4.6"]],
  lagu: [["none", "M -2 3 L -2 -3 L 3 -4 L 3 2"], ["ink", "O -2.9 3.1 0.9 0.8"], ["ink", "O 2.1 2.1 0.9 0.8"]],
};

export function drawIcon(icon: Icon, cx: number, cy: number): Drawing {
  return icon.map(([fill, path]) => ({ fill, lines: flatten(path).map((l) => l.map(([x, y]): Pt => [cx + x, cy + y])) }));
}
