import QRCode from "qrcode";
import { drawableText, drawIcon, drawText, FRAMES, ICONS, textWidth, type Drawing, type Pt } from "./qr-art";

/*
 * QR gaya Coretan (murni; klien & server). Link pendek dimasukkan ke QR versi 10
 * yang jauh lebih besar dari kebutuhannya. Setelah tanda akhir pesan, sisa data
 * tidak dibaca pemindai, jadi isinya dipilih supaya modul mengikuti gambar.
 * Modul yang tetap berbeda dari gambar diberi titik, karena pemindai membaca
 * bagian tengah tiap modul. Koreksi galat tidak dipakai untuk gambar.
 */

const VERSION = 10;
export const DOODLE_SIZE = 57;
const EC = 18;
/** Panjang data tiap blok untuk versi 10 tingkat L. */
const BLOCKS = [68, 68, 69, 69];
const DATA_BYTES = 274;
/** Di atas ini ruang bebasnya terlalu sedikit untuk menggambar. */
const MAX_LINK_BYTES = 150;

export type DoodleInput = { says: string; seed: number; fg: string; bg: string; tint: string };

/* ---------- Reed–Solomon ---------- */

const EXP = new Uint8Array(510);
const LOG = new Uint8Array(256);
for (let i = 0, v = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = v;
  LOG[v] = i;
  v = v & 128 ? (v << 1) ^ 0x11d : v << 1;
}
const mul = (a: number, b: number) => (a && b ? EXP[LOG[a]! + LOG[b]!]! : 0);

const GENERATOR = (() => {
  let g = [1];
  for (let i = 0; i < EC; i++) {
    const next = [...g, 0];
    g.forEach((v, j) => (next[j + 1]! ^= mul(v, EXP[i]!)));
    g = next;
  }
  return g;
})();

function repair(data: ArrayLike<number>): Uint8Array {
  const out = new Uint8Array(EC);
  for (let i = 0; i < data.length; i++) {
    const lead = data[i]! ^ out[0]!;
    out.copyWithin(0, 1);
    out[EC - 1] = 0;
    if (lead) for (let j = 0; j < EC; j++) out[j]! ^= mul(GENERATOR[j + 1]!, lead);
  }
  return out;
}

/* ---------- Letak modul ---------- */

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** Modul tetap (penanda, penyelaras, pewaktu, format) dari pustaka `qrcode`. */
function base(mask: number) {
  const { modules } = QRCode.create("x", { version: VERSION, errorCorrectionLevel: "L", maskPattern: mask as 0 });
  const dark = Uint8Array.from(modules.data as ArrayLike<number>, (v) => (v ? 1 : 0));
  const fixed = Uint8Array.from((modules as unknown as { reservedBit: ArrayLike<number> }).reservedBit, (v) => (v ? 1 : 0));
  return { dark, fixed };
}

/** Urutan modul data: zig-zag dua kolom dari kanan bawah. */
function dataOrder(fixed: Uint8Array): number[] {
  const n = DOODLE_SIZE;
  const order: number[] = [];
  let up = true;
  for (let right = n - 1; right > 0; right -= 2) {
    if (right === 6) right--;
    for (let k = 0; k < n; k++) {
      const y = up ? n - 1 - k : k;
      for (const x of [right, right - 1]) if (!fixed[y * n + x]) order.push(y * n + x);
    }
    up = !up;
  }
  return order;
}

/** Untuk tiap blok dan tiap bit blok itu: modul tempatnya digambar. */
function bitModules(order: number[]): number[][] {
  const at = BLOCKS.map((): number[] => []);
  let p = 0;
  const put = (b: number) => {
    for (let k = 0; k < 8; k++) at[b]!.push(order[p++]!);
  };
  for (let i = 0; i < 69; i++) BLOCKS.forEach((size, b) => i < size && put(b));
  for (let i = 0; i < EC; i++) BLOCKS.forEach((_, b) => put(b));
  return at;
}

/* ---------- Memilih isi bebas ---------- */

/** Modul yang diinginkan; `weight` lebih besar didahulukan. */
export type Wish = { dark: Uint8Array; weight: Float32Array };

/**
 * Matriks QR untuk `text` yang semirip mungkin dengan `wish`. Koreksi galat bersifat
 * linear terhadap XOR, jadi tiap modul adalah jumlah bit bebas: cukup eliminasi Gauss.
 */
export function solveQr(text: string, wish: Wish): { dark: Uint8Array; fixed: Uint8Array } {
  const bytes = new TextEncoder().encode(text);
  if (bytes.length > MAX_LINK_BYTES) throw new RangeError("Link terlalu panjang untuk gaya Coretan.");
  // Mode byte (4 bit) + panjang (16 bit) + isi + tanda akhir (4 bit) = pas kelipatan byte.
  const head = new Uint8Array(DATA_BYTES);
  const nibbles = [4, bytes.length >> 12, (bytes.length >> 8) & 15, (bytes.length >> 4) & 15, bytes.length & 15, ...[...bytes].flatMap((v) => [v >> 4, v & 15]), 0];
  nibbles.forEach((v, i) => (head[i >> 1]! |= i % 2 ? v : v << 4));
  const used = nibbles.length / 2;

  const { fixed } = base(0);
  const at = bitModules(dataOrder(fixed));
  const n = DOODLE_SIZE;
  const messageBits = Array.from({ length: used * 8 }, (_, i) => i);
  const place = (i: number) => {
    let b = 0;
    let bit = i;
    while (bit >= BLOCKS[b]! * 8) bit -= BLOCKS[b++]! * 8;
    return at[b]![bit]!;
  };
  // Bit pesan tidak bisa diubah; pilih mask yang membuatnya paling cocok dengan gambar.
  let mask = 0;
  let best = Infinity;
  MASKS.forEach((m, k) => {
    let cost = 0;
    for (const i of messageBits) {
      const at_ = place(i);
      const v = ((head[i >> 3]! >> (7 - (i & 7))) & 1) ^ (m(at_ % n, Math.floor(at_ / n)) ? 1 : 0);
      if (v !== wish.dark[at_]) cost += wish.weight[at_]!;
    }
    if (cost < best) [best, mask] = [cost, k];
  });
  const flip = MASKS[mask]!;
  const { dark } = base(mask);

  let start = 0;
  BLOCKS.forEach((size, b) => {
    const data = head.slice(start, start + size);
    const firstFree = Math.max(0, Math.min(size, used - start)) * 8;
    start += size;
    const free = size * 8 - firstFree;
    const total = (size + EC) * 8;
    const words = (free >> 5) + 1; // satu bit tambahan untuk nilai tetap
    const rows = Array.from({ length: total }, () => new Uint32Array(words));
    const set = (row: number, col: number) => (rows[row]![col >> 5]! |= 1 << (col & 31));
    const known = [...data, ...repair(data)];
    for (let i = 0; i < total; i++) if ((known[i >> 3]! >> (7 - (i & 7))) & 1) set(i, free);
    for (let f = 0; f < free; f++) {
      const bit = firstFree + f;
      const unit = new Uint8Array(size);
      unit[bit >> 3] = 128 >> (bit & 7);
      set(bit, f);
      repair(unit).forEach((v, j) => {
        for (let k = 0; k < 8; k++) if ((v >> (7 - k)) & 1) set((size + j) * 8 + k, f);
      });
    }

    const cells = at[b]!;
    const target = cells.map((m) => wish.dark[m]! ^ (flip(m % n, Math.floor(m / n)) ? 1 : 0));
    const order = cells.map((_, i) => i).sort((p, q) => wish.weight[cells[q]!]! - wish.weight[cells[p]!]!);
    const pivots: { col: number; row: Uint32Array }[] = [];
    for (const i of order) {
      if (pivots.length === free) break;
      const row = rows[i]!.slice();
      if (target[i]) row[free >> 5]! ^= 1 << (free & 31); // baris = 0 berarti keinginan terpenuhi
      for (const p of pivots) if ((row[p.col >> 5]! >>> (p.col & 31)) & 1) for (let w = 0; w < words; w++) row[w]! ^= p.row[w]!;
      let col = -1;
      for (let w = 0; w < words && col < 0; w++) if (row[w]) col = w * 32 + (31 - Math.clz32(row[w]! & -row[w]!));
      if (col >= 0 && col < free) pivots.push({ col, row });
    }
    // Substitusi mundur: bit bebas tanpa pivot dibiarkan 0.
    const x = new Uint32Array(words);
    x[free >> 5]! |= 1 << (free & 31);
    const parity = (row: Uint32Array) => {
      let v = 0;
      for (let w = 0; w < words; w++) v ^= row[w]! & x[w]!;
      v ^= v >>> 16;
      v ^= v >>> 8;
      v ^= v >>> 4;
      return (0x6996 >> (v & 15)) & 1;
    };
    for (let k = pivots.length - 1; k >= 0; k--) {
      const { col, row } = pivots[k]!;
      if (parity(row)) x[col >> 5]! ^= 1 << (col & 31);
    }
    for (let i = 0; i < total; i++) {
      const m = cells[i]!;
      dark[m] = parity(rows[i]!) ^ (flip(m % n, Math.floor(m / n)) ? 1 : 0);
    }
  });
  return { dark, fixed };
}

/* ---------- Tata letak ---------- */

function random(seed: number) {
  let a = (seed + 1) * 0x9e3779b1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Random = () => number;

function shuffled<T>(list: readonly T[], rnd: Random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

const WIDE = 55;

/** Satu baris, atau dua baris seimbang bila satu baris terlalu lebar. */
function splitLines(text: string): string[] {
  if (!text) return [];
  const words = text.split(" ");
  if (textWidth(text) <= WIDE * 0.8 || words.length === 1) return [text];
  let best: string[] = [text];
  let size = Infinity;
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const w = Math.max(...pair.map(textWidth));
    if (w < size) [best, size] = [pair, w];
  }
  return best;
}

/** Kisi 5×5 sel selebar 11 modul; kotak penyelaras QR jatuh tepat di tengah sel. */
function compose(text: string, rnd: Random): Drawing {
  const mid = (i: number) => 6.5 + i * 11;
  const frames = shuffled(Object.values(FRAMES), rnd);
  const icons = shuffled(Object.values(ICONS), rnd);
  let next = 0;
  const out: Drawing = [];
  const free = (x: number, y: number) => out.push(...drawIcon(icons[next++ % icons.length]!, x, y));
  [[2, 0], [0, 2], [2, 2], [4, 2], [2, 4], [4, 4]].forEach(([c, r], i) => out.push(...drawIcon(frames[i]!, mid(c!), mid(r!))));
  [[1, 0], [3, 0], [1, 2], [3, 2], [1, 4], [3, 4]].forEach(([c, r]) => free(mid(c!), mid(r!)));

  const lines = splitLines(text);
  const rows = lines.length === 1 ? [3] : [1, 3];
  for (const r of [1, 3]) {
    const line = lines[rows.indexOf(r)];
    if (!line) {
      for (let c = 0; c < 5; c++) free(mid(c), mid(r));
      continue;
    }
    const w = textWidth(line);
    const scale = Math.min(1, WIDE / w);
    const width = w * scale;
    const room = Math.floor((WIDE - width) / 11.5);
    const left = Math.floor(rnd() * (room + 1));
    const at = 1 + left * 11 + (WIDE - width - room * 11) / 2;
    for (let c = 0; c < left; c++) free(mid(c), mid(r));
    out.push(...drawText(line, scale === 1 ? Math.floor(at) + 0.5 : at, mid(r) - (scale === 1 ? 3 : 3.5 * scale), scale));
    for (let c = 0; c < room - left; c++) free(mid(4 - c), mid(r));
  }
  return out;
}

/** Goyangan halus supaya garis terasa digambar tangan. */
function wobble(art: Drawing, rnd: Random): Drawing {
  const [a, b, c, d] = [rnd() * 6, rnd() * 6, rnd() * 6, rnd() * 6];
  return art.map(({ fill, lines }) => ({
    fill,
    lines: lines.map((l) => l.map(([x, y]): Pt => [x + 0.1 * Math.sin(y * 0.45 + a) + 0.03 * Math.sin(x * 1.7 + b), y + 0.1 * Math.sin(x * 0.4 + c) + 0.03 * Math.sin(y * 1.9 + d)])),
  }));
}

function inside(line: readonly Pt[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [ax, ay] = line[i]!;
    const [bx, by] = line[j]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

const HALF = 0.5;

/** Jarak tiap modul ke garis terdekat dan apakah modul itu berada di dalam bentuk. */
function measure(art: Drawing) {
  const n = DOODLE_SIZE;
  const near = new Float32Array(n * n).fill(9);
  const fill = new Uint8Array(n * n); // 1 warna muda, 2 tinta
  for (const shape of art) {
    for (const line of shape.lines) {
      for (let i = 1; i < line.length; i++) {
        const [ax, ay] = line[i - 1]!;
        const [bx, by] = line[i]!;
        const [dx, dy] = [bx - ax, by - ay];
        const len = dx * dx + dy * dy;
        for (let y = Math.max(0, Math.floor(Math.min(ay, by) - 2)); y < Math.min(n, Math.max(ay, by) + 2); y++) {
          for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - 2)); x < Math.min(n, Math.max(ax, bx) + 2); x++) {
            const [px, py] = [x + 0.5 - ax, y + 0.5 - ay];
            const u = len ? Math.max(0, Math.min(1, (px * dx + py * dy) / len)) : 0;
            const dist = Math.hypot(px - u * dx, py - u * dy);
            if (dist < near[y * n + x]!) near[y * n + x] = dist;
          }
        }
      }
      if (shape.fill === "none") continue;
      const ys = line.map((p) => p[1]);
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(n, Math.max(...ys)); y++) for (let x = 0; x < n; x++) if (inside(line, x + 0.5, y + 0.5)) fill[y * n + x] = shape.fill === "ink" ? 2 : 1;
    }
  }
  return { near, fill };
}

/* ---------- SVG ---------- */

const S = 10;
const QUIET = 4;
const r1 = (v: number) => String(Math.round((v + QUIET) * S * 10) / 10);
const pathOf = (line: readonly Pt[]) => `M${line.map(([x, y]) => `${r1(x)} ${r1(y)}`).join("L")}`;
const dots = (cells: Pt[]) => cells.map(([x, y]) => `M${r1(x + 0.5)} ${r1(y + 0.5)}h0`).join("");

const square = (x: number, y: number, size: number): Pt[] => {
  const side = (ax: number, ay: number, bx: number, by: number) => [0, 1, 2, 3].map((k): Pt => [ax + ((bx - ax) * k) / 4, ay + ((by - ay) * k) / 4]);
  return [...side(x, y, x + size, y), ...side(x + size, y, x + size, y + size), ...side(x + size, y + size, x, y + size), ...side(x, y + size, x, y), [x, y]];
};

export const canDoodle = (text: string) => new TextEncoder().encode(text).length <= MAX_LINK_BYTES;

/** SVG lengkap. Semua teks digambar sebagai garis, jadi tidak ada teks pengguna di dalam SVG. */
export function buildDoodleSvg(text: string, { says, seed, fg, bg, tint }: DoodleInput, px: number): string {
  const n = DOODLE_SIZE;
  const rnd = random(seed);
  const art = wobble(compose(drawableText(says), rnd), rnd);
  const { near, fill } = measure(art);

  const wish: Wish = { dark: new Uint8Array(n * n), weight: new Float32Array(n * n) };
  for (let i = 0; i < n * n; i++) {
    const d = near[i]!;
    const noise = rnd();
    const ink = d < HALF || fill[i] === 2;
    wish.dark[i] = ink || (d > 9 - 1e-6 && !fill[i] && rnd() < 0.3) ? 1 : 0;
    wish.weight[i] = (ink ? 6 : d < 1.3 ? 5 : fill[i] ? 4 : d < 2 ? 2 : 1) + noise * 0.9;
  }
  const { dark } = solveQr(text, wish);

  const aligned = [6, 28, 50].flatMap((x) => [6, 28, 50].map((y): Pt => [x, y])).filter(([x, y]) => !(x === 6 && y === 6) && !(x === 50 && y === 6) && !(x === 6 && y === 50));
  const finders: Pt[] = [[0, 0], [n - 7, 0], [0, n - 7]];
  const drawn = (x: number, y: number) => finders.some(([fx, fy]) => x >= fx - 1 && x <= fx + 7 && y >= fy - 1 && y <= fy + 7) || aligned.some(([ax, ay]) => Math.abs(x - ax) <= 2 && Math.abs(y - ay) <= 2);

  const loose: Pt[] = [];
  const add: Pt[] = [];
  const nudge: Pt[] = [];
  const cut: Pt[] = [];
  const cutTint: Pt[] = [];
  const isLoose = new Uint8Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      if (drawn(x, y)) continue;
      const d = near[i]!;
      const solid = fill[i] === 2;
      if (dark[i]) {
        if (solid || d < HALF - 0.1) continue;
        if (d > 1.3 && !fill[i]) {
          loose.push([x, y]);
          isLoose[i] = 1;
        } else (d < 0.75 ? nudge : add).push([x, y]); // dekat garis cukup titik kecil, supaya tidak bergerigi
      } else if (solid || d < HALF + 0.1) (fill[i] === 1 ? cutTint : cut).push([x, y]);
    }
  }
  // Sebagian titik lepas yang bertetangga disambung garis tipis, seperti coretan pulpen.
  const links = loose
    .flatMap(([x, y]) => [[1, 0], [0, 1], [1, 1]].filter(([dx, dy]) => x + dx! < n && y + dy! < n && isLoose[(y + dy!) * n + x + dx!] && rnd() < (dx && dy ? 0.12 : 0.5)).map(([dx, dy]) => `M${r1(x + 0.5)} ${r1(y + 0.5)}L${r1(x + dx! + 0.5)} ${r1(y + dy! + 0.5)}`))
    .join("");

  const marks: Drawing = wobble(
    [
      ...finders.flatMap(([x, y]): Drawing => [
        { fill: "none", lines: [square(x + 0.5, y + 0.5, 6)] },
        { fill: "ink", lines: [square(x + 2.5, y + 2.5, 2)] },
      ]),
      ...aligned.flatMap(([x, y]): Drawing => [
        { fill: "none", lines: [square(x - 1.5, y - 1.5, 4)] },
        { fill: "ink", lines: [square(x + 0.35, y + 0.35, 0.3)] },
      ]),
    ],
    rnd,
  );
  const draw = (shapes: Drawing) =>
    shapes.map(({ fill: f, lines }) => `<path d="${lines.map(pathOf).join("")}"${f === "none" ? "" : ` fill="${f === "ink" ? fg : tint}"`}/>`).join("");
  const size = (n + QUIET * 2) * S;
  const spots = (cells: Pt[], color: string, width: number) => (cells.length ? `<path stroke="${color}" stroke-width="${width}" d="${dots(cells)}"/>` : "");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${px}" height="${px}" role="img" aria-label="Kode QR">` +
    `<rect width="${size}" height="${size}" rx="24" fill="${bg}"/>` +
    `<g fill="none" stroke="${fg}" stroke-width="${S}" stroke-linecap="round" stroke-linejoin="round">` +
    `<path stroke-width="3.6" d="${links}"/>` +
    spots(loose, fg, 8) +
    draw(art) +
    spots(add, fg, 7.5) +
    spots(nudge, fg, 6) +
    spots(cut, bg, 7) +
    spots(cutTint, tint, 7) +
    draw(marks) +
    `</g></svg>`
  );
}
