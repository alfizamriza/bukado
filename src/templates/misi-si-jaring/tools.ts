import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* Perkakas dan kotaknya, disusun dari bentuk dasar. Warna per titik; biru-abu = logam. */

const METAL = "#9aa0a6";
const DARK = "#2b292d";
const RED = "#a8101c";
const WOOD = "#c9a36a";

function part(g: THREE.BufferGeometry, color: string, at: [number, number, number] = [0, 0, 0], turn: [number, number, number] = [0, 0, 0]): THREE.BufferGeometry {
  const c = new THREE.Color(color);
  const flat = g.index ? g.toNonIndexed() : g;
  if (flat !== g) g.dispose();
  flat.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1)));
  const n = flat.getAttribute("position").count;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
  flat.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return flat;
}
function join(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return g;
}
const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const rod = (r1: number, r2: number, h: number, n = 10) => new THREE.CylinderGeometry(r1, r2, h, n);
const LIE: [number, number, number] = [0, 0, Math.PI / 2];

/** Semua perkakas rebah di sepanjang sumbu x, tebal ±0.25. */
export const TOOLS: (() => THREE.BufferGeometry)[] = [
  // Palu
  () => join([part(rod(0.07, 0.09, 1.5), WOOD, [-0.1, 0, 0], LIE), part(box(0.3, 0.26, 0.5), METAL, [0.72, 0, 0]), part(box(0.16, 0.2, 0.34), METAL, [0.72, 0, -0.38], [0.25, 0, 0]), part(rod(0.11, 0.11, 0.5), RED, [-0.6, 0, 0], LIE)]),
  // Obeng
  () => join([part(rod(0.15, 0.13, 0.62, 8), RED, [-0.5, 0, 0], LIE), part(rod(0.045, 0.045, 0.95), METAL, [0.27, 0, 0], LIE), part(box(0.16, 0.03, 0.12), METAL, [0.8, 0, 0])]),
  // Kunci pas
  () => join([part(box(1.1, 0.12, 0.2), METAL), part(new THREE.TorusGeometry(0.2, 0.085, 6, 14, Math.PI * 1.5), METAL, [0.72, 0, 0], [Math.PI / 2, 0, Math.PI / 4]), part(new THREE.TorusGeometry(0.16, 0.07, 6, 14), METAL, [-0.68, 0, 0], [Math.PI / 2, 0, 0])]),
  // Gergaji
  () => join([part(box(1.35, 0.04, 0.42), METAL, [0.25, 0, 0]), part(box(0.42, 0.15, 0.52), DARK, [-0.58, 0, 0]), ...Array.from({ length: 9 }, (_, i) => part(new THREE.ConeGeometry(0.07, 0.12, 4), METAL, [-0.28 + i * 0.145, 0, 0.24], [Math.PI / 2, 0, 0]))]),
  // Gulungan lakban
  () => join([part(new THREE.TorusGeometry(0.34, 0.15, 8, 22), "#e0c48c", [0, 0, 0], [Math.PI / 2, 0, 0]), part(rod(0.24, 0.24, 0.24, 18), DARK)]),
  // Tang
  () => join([part(box(0.75, 0.13, 0.13), RED, [-0.35, 0, 0.14], [0, 0.16, 0]), part(box(0.75, 0.13, 0.13), RED, [-0.35, 0, -0.14], [0, -0.16, 0]), part(rod(0.13, 0.13, 0.18, 12), METAL, [0.05, 0, 0]), part(box(0.5, 0.12, 0.1), METAL, [0.33, 0, 0.07], [0, 0.1, 0]), part(box(0.5, 0.12, 0.1), METAL, [0.33, 0, -0.07], [0, -0.1, 0])]),
];

export const BOX = { x: 1.95, z: 1.35, y: 0.95 };

export function toolbox(): THREE.BufferGeometry {
  const { x, z, y } = BOX;
  const t = 0.1;
  return join([
    part(box(x * 2, t, z * 2), DARK, [0, t / 2, 0]),
    part(box(x * 2, y, t), RED, [0, y / 2, z]),
    part(box(x * 2, y, t), RED, [0, y / 2, -z]),
    part(box(t, y, z * 2 + t), RED, [x, y / 2, 0]),
    part(box(t, y, z * 2 + t), RED, [-x, y / 2, 0]),
    // Tutup terbuka ke belakang, gembok, dan pegangan samping
    part(box(x * 2, t, z * 1.5), RED, [0, y + 0.62, -z - 0.72], [-1.02, 0, 0]),
    part(box(0.34, 0.32, 0.1), METAL, [0, y - 0.25, z + 0.08]),
    part(new THREE.TorusGeometry(0.2, 0.045, 6, 14, Math.PI), METAL, [x + 0.08, 0.5, 0], [0, Math.PI / 2, 0]),
    part(new THREE.TorusGeometry(0.2, 0.045, 6, 14, Math.PI), METAL, [-x - 0.08, 0.5, 0], [0, Math.PI / 2, 0]),
  ]);
}

export function cake(): THREE.BufferGeometry {
  const drip = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    return part(new THREE.SphereGeometry(0.115, 8, 6), "#f4e2c0", [Math.cos(a) * 0.93, 0.5 - (i % 3) * 0.07, Math.sin(a) * 0.93]);
  });
  const pearls = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return part(new THREE.SphereGeometry(0.06, 7, 5), RED, [Math.cos(a) * 0.62, 1.04, Math.sin(a) * 0.62]);
  });
  return join([
    part(rod(1.25, 1.2, 0.08, 36), DARK, [0, 0.0, 0]),
    part(rod(0.95, 0.95, 0.55, 36), RED, [0, 0.3, 0]),
    part(rod(0.97, 0.97, 0.1, 36), "#f4e2c0", [0, 0.58, 0]),
    part(rod(0.66, 0.66, 0.4, 32), "#f4e2c0", [0, 0.82, 0]),
    ...drip,
    ...pearls,
  ]);
}

export const candle = () => join([part(rod(0.045, 0.045, 0.42, 10), "#fff4dc"), part(rod(0.048, 0.048, 0.07, 10), RED, [0, 0.08, 0]), part(rod(0.048, 0.048, 0.07, 10), RED, [0, -0.08, 0]), part(rod(0.01, 0.01, 0.08, 5), DARK, [0, 0.24, 0])]);

export const waterTower = () =>
  join([
    part(rod(1.3, 1.3, 2.2, 14), "#6a5a4a", [0, 2.9, 0]),
    part(new THREE.ConeGeometry(1.55, 1.1, 14), DARK, [0, 4.5, 0]),
    ...[-0.8, 0.8].flatMap((x) => [-0.8, 0.8].map((z) => part(box(0.14, 1.9, 0.14), DARK, [x, 0.9, z]))),
  ]);

/** Satu lantai tangga darurat, menempel di dinding sebelah -x. */
export const fireEscape = () =>
  join([
    part(box(1, 0.08, 3.2), DARK, [0.5, 0, 0]),
    part(box(0.05, 0.05, 3.2), DARK, [1, 0.9, 0]),
    part(box(0.05, 0.05, 3.2), DARK, [1, 0.45, 0]),
    ...[-1.55, -0.78, 0, 0.78, 1.55].map((z) => part(box(0.05, 0.9, 0.05), DARK, [1, 0.45, z])),
    part(box(0.5, 0.06, 4.1), DARK, [0.55, 1.5, 0], [0.84, 0, 0]),
  ]);

/* ---------- Tekstur relief prosedural (PBR) ---------- */

/** Bata + goresan: normal.xy, kekasaran, tinggi. Dihitung sekali di browser. */
export function reliefTexture(size = 256): THREE.DataTexture {
  const h = new Float32Array(size * size);
  const rand = (x: number, y: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const smooth = (x: number, y: number, n: number) => {
    const fx = (x / size) * n;
    const fy = (y / size) * n;
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const u = fx - i;
    const v = fy - j;
    const at = (a: number, b: number) => rand(((a % n) + n) % n, (((b % n) + n) % n) + n * 7);
    const k = (t: number) => t * t * (3 - 2 * t);
    return (at(i, j) * (1 - k(u)) + at(i + 1, j) * k(u)) * (1 - k(v)) + (at(i, j + 1) * (1 - k(u)) + at(i + 1, j + 1) * k(u)) * k(v);
  };
  const ROWS = 12;
  const COLS = 5;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const row = Math.floor((y / size) * ROWS);
      const fy = (y / size) * ROWS - row;
      const sx = (x / size) * COLS + (row % 2) * 0.5;
      const col = Math.floor(sx) % COLS;
      const fx = sx - Math.floor(sx);
      const mortar = Math.min(Math.min(fx, 1 - fx) * 2.6, Math.min(fy, 1 - fy) * 1.1);
      const brick = Math.min(1, mortar * 7);
      h[y * size + x] = brick * (0.55 + rand(col, row) * 0.3) + (smooth(x, y, 8) * 0.5 + smooth(x, y, 32) * 0.3 + rand(x, y) * 0.12) * 0.35;
    }
  const data = new Uint8Array(size * size * 4);
  const at = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)]!;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const v = at(x, y);
      data[i] = Math.max(0, Math.min(255, 127.5 - (at(x + 1, y) - at(x - 1, y)) * 120));
      data[i + 1] = Math.max(0, Math.min(255, 127.5 - (at(x, y + 1) - at(x, y - 1)) * 120));
      data[i + 2] = Math.max(0, Math.min(255, (1.1 - v * 0.6) * 255));
      data[i + 3] = Math.max(0, Math.min(255, v * 255));
    }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
