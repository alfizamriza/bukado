/*
 * Bentuk luar QR (murni; klien & server). Tiap bentuk adalah poligon tertutup.
 * QR yang asli selalu utuh di dalam persegi terbesar yang muat di bentuknya;
 * sisa ruang bentuk diisi modul hiasan (lihat buildQrSvg).
 */

export type Point = readonly [number, number];
export const QR_SHAPES = ["square", "circle", "heart", "star", "badge", "diamond", "octagon"] as const;
export type QrShape = (typeof QR_SHAPES)[number];
export type QrOuterShape = Exclude<QrShape, "square">;

export const QR_SHAPE_LABEL: Record<QrShape, string> = {
  square: "Persegi",
  circle: "Lingkaran",
  heart: "Hati",
  star: "Bintang",
  badge: "Lencana",
  diamond: "Wajik",
  octagon: "Segi delapan",
};

const polar = (steps: number, radius: (angle: number) => number): Point[] =>
  Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return [Math.cos(a) * radius(a), Math.sin(a) * radius(a)];
  });

/** Bulatkan sudut poligon: tiap sudut diganti kurva Bézier kuadratik. */
function roundCorners(points: Point[], amount: number, steps = 8): Point[] {
  return points.flatMap((p, i) => {
    const prev = points[(i + points.length - 1) % points.length]!;
    const next = points[(i + 1) % points.length]!;
    const toward = (q: Point): Point => [p[0] + (q[0] - p[0]) * amount, p[1] + (q[1] - p[1]) * amount];
    const a = toward(prev);
    const b = toward(next);
    return Array.from({ length: steps + 1 }, (_, s): Point => {
      const t = s / steps;
      const u = 1 - t;
      return [u * u * a[0] + 2 * u * t * p[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p[1] + t * t * b[1]];
    });
  });
}

/** Hati gemuk dengan lekuk dangkal, supaya QR di dalamnya tidak terlalu kecil. */
function heart(): Point[] {
  return Array.from({ length: 120 }, (_, i): Point => {
    const t = (i / 120) * Math.PI * 2;
    const s = Math.sin(t);
    return [15.5 * Math.sign(s) * Math.abs(s) ** 2.2, -(13 * Math.cos(t) - 3.4 * Math.cos(2 * t) - 1.6 * Math.cos(3 * t) - 0.6 * Math.cos(4 * t))];
  });
}

function star(): Point[] {
  const corners = Array.from({ length: 10 }, (_, i): Point => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.58 : 1;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  return roundCorners(corners, 0.16);
}

const OUTLINES: Record<QrOuterShape, () => Point[]> = {
  circle: () => polar(120, () => 1),
  heart,
  star,
  // Lengkung keluar jatuh tepat di keempat sudut QR.
  badge: () => polar(240, (a) => 1 - 0.05 * Math.cos(12 * a)),
  diamond: () => roundCorners([[0, -1], [1, 0], [0, 1], [-1, 0]], 0.06),
  octagon: () => roundCorners([[-0.6, -1], [0.6, -1], [1, -0.6], [1, 0.6], [0.6, 1], [-0.6, 1], [-1, 0.6], [-1, -0.6]], 0.08),
};

export function insidePolygon(points: readonly Point[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i]!;
    const [xj, yj] = points[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Jarak titik ke tepi poligon. */
export function distanceToEdge(points: readonly Point[], x: number, y: number): number {
  let best = Infinity;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[j]!;
    const [bx, by] = points[i]!;
    const dx = bx - ax;
    const dy = by - ay;
    const len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len)) : 0;
    best = Math.min(best, (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2);
  }
  return Math.sqrt(best);
}

/** Persegi (pusat x = 0, sumbu simetri) muat seluruhnya di dalam poligon? */
function squareFits(points: readonly Point[], cy: number, half: number): boolean {
  const corners = [[-half, cy - half], [half, cy - half], [-half, cy + half], [half, cy + half]] as const;
  return corners.every(([x, y]) => insidePolygon(points, x, y)) && !points.some(([x, y]) => Math.abs(x) < half && Math.abs(y - cy) < half);
}

const cache = new Map<QrOuterShape, Point[]>();

/** Poligon bentuk, diskalakan sehingga persegi terbesar di dalamnya berpusat di (0,0) dengan setengah sisi 1. */
export function shapeAroundUnitSquare(shape: QrOuterShape): Point[] {
  const cached = cache.get(shape);
  if (cached) return cached;
  const points = OUTLINES[shape]();
  const ys = points.map((p) => p[1]);
  const top = Math.min(...ys);
  const span = Math.max(...ys) - top;
  let best = { cy: 0, half: 0 };
  for (let i = 1; i < 80; i++) {
    const cy = top + (span * i) / 80;
    let lo = best.half;
    if (!squareFits(points, cy, lo + span * 1e-4)) continue;
    let hi = span;
    for (let k = 0; k < 24; k++) {
      const mid = (lo + hi) / 2;
      if (squareFits(points, cy, mid)) lo = mid;
      else hi = mid;
    }
    best = { cy, half: lo };
  }
  const result = points.map(([x, y]): Point => [x / best.half, (y - best.cy) / best.half]);
  cache.set(shape, result);
  return result;
}
