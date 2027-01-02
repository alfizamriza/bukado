/*
 * Tata letak & garis waktu Kebun Bunga (murni, tanpa Three.js).
 *
 * Satuan gulir `u` = tinggi layar. Taman berbentuk hati terletak di bidang XZ:
 * ujung bawah hati di z positif, kamera berjalan ke arah z negatif.
 */

export type StopKind = "surat" | "buket" | "foto" | "suara" | "playlist";
export const STOP_ORDER: readonly StopKind[] = ["surat", "buket", "foto", "suara", "playlist"];

const INTRO = 2.4; // turun dari langit sampai sejajar bunga
const LEAD = 0.7; // jarak gulir menuju pemberhentian pertama
const SEGMENT = 1.7; // antar pemberhentian
const WANDER = 1.5; // berjalan terakhir sebelum kelopak terbang
const FLY = 1.7;
const FORM = 1.5;
const HOLD = 0.5;

const START_Z = 17.5;
const FIRST_Z = 10.5;
const STEP_Z = 6.6;
/** Jarak kamera dari benda saat berhenti. */
export const VIEW_DISTANCE = 3.7;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (v: number) => {
  const t = clamp01(v);
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export type Vec3 = { x: number; y: number; z: number };
export type StopPlace = { kind: StopKind; u: number; pos: Vec3 };
export type Timeline = { stops: StopPlace[]; flyAt: number; formAt: number; endAt: number };

/** Jalan setapak: sedikit berkelok supaya terasa menelusuri kebun. */
export const pathX = (z: number) => 1.5 * Math.sin(z * 0.23 + 0.6);

export function buildTimeline(kinds: readonly StopKind[]): Timeline {
  const stops = kinds.map((kind, i): StopPlace => {
    const z = FIRST_Z - STEP_Z * i;
    return { kind, u: INTRO + LEAD + SEGMENT * i, pos: { x: pathX(z) + (i % 2 ? -1 : 1) * 1.15, y: 1.0, z } };
  });
  const last = stops.length ? stops[stops.length - 1]!.u : INTRO;
  const flyAt = last + WANDER;
  const formAt = flyAt + FLY;
  return { stops, flyAt, formAt, endAt: formAt + FORM + HOLD };
}

export type Pose = {
  pos: Vec3;
  /** Radian. pitch -π/2 = tegak lurus ke bawah. */
  pitch: number;
  yaw: number;
  /** 0 = pemandangan dari atas, 1 = di antara bunga. */
  ground: number;
  fly: number;
  form: number;
};

/** Kedudukan z kamera di jalan setapak; melambat di tiap pemberhentian. */
function walkZ(t: Timeline, u: number): number {
  const keys: [number, number][] = [[INTRO * 0.82, START_Z], ...t.stops.map((s): [number, number] => [s.u, s.pos.z + VIEW_DISTANCE])];
  const [lastU, lastZ] = keys[keys.length - 1]!;
  keys.push([Math.max(t.flyAt + 0.4, lastU + 1), lastZ - 7.5]);
  if (u <= keys[0]![0]) return START_Z;
  for (let i = 1; i < keys.length; i++) {
    const [u0, z0] = keys[i - 1]!;
    const [u1, z1] = keys[i]!;
    if (u > u1) continue;
    const k = (u - u0) / (u1 - u0);
    return mix(z0, z1, mix(k, smooth(k), 0.75));
  }
  return keys[keys.length - 1]![1];
}

/**
 * Kedudukan kamera pada gulir `u`. `halfW`/`halfH` = tangen setengah sudut
 * pandang, dipakai supaya seluruh hati muat di layar HP maupun desktop.
 */
export function cameraPose(t: Timeline, u: number, halfW: number, halfH: number): Pose {
  const topY = Math.max(21.5 / halfW, 34 / halfH);
  const d = clamp01(u / INTRO);
  const down = smooth(d);
  const groundY = 1.6;
  const z = walkZ(t, u);

  // Turun cepat di awal lalu melambat (interpolasi logaritmik).
  const y = Math.exp(mix(Math.log(topY), Math.log(groundY), Math.pow(down, 0.85)));
  const settle = smooth((d - 0.35) / 0.65);
  const x = mix(0, pathX(z), down);
  // Hati sedikit di atas tengah layar: ruang bawah dipakai untuk nama.
  const topZ = topY * halfH * 0.28;
  const camZ = mix(topZ, z, smooth(d * 1.15));

  let yaw = Math.atan2(-(pathX(z - 4) - pathX(z)), 4) * 0.7;
  let pitch = mix(-Math.PI / 2, -0.13, settle);
  for (const s of t.stops) {
    const near = Math.exp(-Math.pow((u - s.u) / (u < s.u ? 0.5 : 0.34), 2));
    const dx = s.pos.x - x;
    const dz = Math.max(1.2, camZ - s.pos.z);
    yaw = mix(yaw, -Math.atan2(dx, dz), near * 0.92);
    pitch = mix(pitch, Math.atan2(s.pos.y - 0.12 - y, dz), near * settle * 0.85);
  }

  // Penutup: kamera naik dan menatap langit.
  const rise = smooth((u - t.flyAt + 0.55) / 1.5);
  return {
    pos: { x, y: y + rise * 2.4, z: camZ },
    pitch: mix(pitch, 0.16, rise),
    yaw: yaw * (1 - rise * 0.6) * settle,
    ground: smooth((d - 0.3) / 0.6),
    fly: clamp01((u - t.flyAt) / FLY),
    form: clamp01((u - t.formAt) / FORM),
  };
}

/* ---------- Air ---------- */

/** Genangan lonjong di bidang tanah. Semua sebidang, jadi cukup satu pantulan. */
export type Pond = { x: number; z: number; rx: number; rz: number };
export const MAX_PONDS = 4;

/** Genangan di depan benda pertama, ketiga, kelima, dan kolam di ujung jalan. */
export function buildPonds(t: Timeline): Pond[] {
  const puddles = t.stops
    .filter((_, i) => i % 2 === 0)
    .slice(0, MAX_PONDS - 1)
    .map((s): Pond => {
      const from = s.pos.z + VIEW_DISTANCE;
      return { x: mix(s.pos.x, pathX(from), 0.25), z: s.pos.z + 0.85, rx: 1.05, rz: 0.62 };
    });
  const end = walkZ(t, t.endAt);
  return [...puddles, { x: pathX(end - 5.4) * 0.6 + pathX(end) * 0.4, z: end - 5.4, rx: 3.9, rz: 2.5 }];
}

export const inPond = (ponds: readonly Pond[], x: number, z: number, margin: number) =>
  ponds.some((p) => ((x - p.x) / (p.rx + margin)) ** 2 + ((z - p.z) / (p.rz + margin)) ** 2 < 1);

/* ---------- Hati ---------- */

const HEART_W = 18;
const HEART_H = 17;
const HEART_Z = 1.5;

/** Titik (x, z) berada di dalam taman hati? */
export function insideHeart(x: number, z: number): boolean {
  const X = x / HEART_W;
  const Y = -(z - HEART_Z) / HEART_H;
  const k = X * X + Y * Y - 1;
  return k * k * k - X * X * Y * Y * Y <= 0;
}

/** Titik-titik di tepi hati dengan jarak kira-kira `gap`. */
export function heartOutline(gap: number): { x: number; z: number }[] {
  const at = (a: number) => {
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    let lo = 0;
    let hi = 40;
    for (let i = 0; i < 24; i++) {
      const m = (lo + hi) / 2;
      if (insideHeart(dx * m, HEART_Z + dz * m)) lo = m;
      else hi = m;
    }
    return { x: dx * lo, z: HEART_Z + dz * lo };
  };
  const out = [at(0)];
  for (let a = 0.002; a < Math.PI * 2; a += 0.002) {
    const p = at(a);
    const q = out[out.length - 1]!;
    if (Math.hypot(p.x - q.x, p.z - q.z) >= gap) out.push(p);
  }
  return out;
}

export function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Tanaman ---------- */

export const PLANTS = ["daisy", "poppy", "peony", "kosmos", "kuning", "biru", "putih", "lavender", "rumput"] as const;
export type Plant = (typeof PLANTS)[number];

export type Seed = Vec3 & {
  scale: number;
  rot: number;
  phase: number;
  shade: number;
  /** 1 = merunduk saat kamera di bawah (jalan setapak & depan benda), 2 = hilang (di atas air). */
  low: number;
  /** 0 = selalu tampak; >0 = baru tumbuh saat kamera turun. */
  grow: number;
};

const SIZE: Record<Plant, [number, number]> = {
  daisy: [0.95, 1.4],
  poppy: [1.05, 1.6],
  peony: [1.05, 1.6],
  kosmos: [0.95, 1.5],
  kuning: [0.85, 1.35],
  biru: [0.75, 1.2],
  putih: [0.9, 1.3],
  lavender: [1.3, 1.9],
  rumput: [1.0, 1.6],
};
const HEART_MIX: Plant[] = ["peony", "peony", "poppy", "poppy", "kosmos", "kosmos", "kuning", "biru", "putih", "daisy"];
const FIELD_MIX: Plant[] = ["peony", "poppy", "kosmos", "kosmos", "kuning", "kuning", "biru", "putih", "daisy", "daisy", "lavender", "rumput"];

/** Jarak titik ke garis pandang dari tempat berhenti ke benda. */
function blocksView(t: Timeline, x: number, z: number): boolean {
  return t.stops.some((s) => {
    const fromZ = s.pos.z + VIEW_DISTANCE;
    if (z < s.pos.z - 0.15 || z > fromZ) return false;
    const k = (z - s.pos.z) / VIEW_DISTANCE;
    return Math.abs(x - mix(s.pos.x, pathX(fromZ), k)) < mix(1.15, 0.5, k);
  });
}

/** Tanam seluruh kebun. `density` 1 = desktop, lebih kecil untuk HP. */
export function plantGarden(t: Timeline, density: number): Record<Plant, Seed[]> {
  const rnd = mulberry32(20270101);
  const between = (a: number, b: number) => a + (b - a) * rnd();
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rnd() * list.length)]!;
  const beds = Object.fromEntries(PLANTS.map((p) => [p, [] as Seed[]])) as Record<Plant, Seed[]>;

  const ponds = buildPonds(t);
  const plant = (kind: Plant, x: number, z: number, grow: number, size = 1, short = false) => {
    const [a, b] = SIZE[kind];
    // Kebun dari atas tetap utuh: bunga di atas air merunduk sampai hilang saat kamera turun.
    const wet = inPond(ponds, x, z, 0.22);
    if (wet && grow > 0) return;
    const upright = kind === "lavender" || kind === "rumput";
    const scale = between(a, b) * size;
    const low = wet ? 2 : short || Math.abs(x - pathX(z)) < 0.85 || blocksView(t, x, z) ? 1 : 0;
    beds[kind].push({
      x,
      z,
      y: upright ? scale * 0.47 : between(0.12, 0.85),
      scale,
      rot: upright ? between(-0.12, 0.12) : between(0, Math.PI * 2),
      phase: between(0, Math.PI * 2),
      shade: between(0.9, 1.06),
      low,
      grow,
    });
  };

  const cell = 0.68 / Math.sqrt(density);
  for (let x = -21; x < 21; x += cell) {
    for (let z = -19; z < 20; z += cell) {
      const px = x + between(-0.45, 0.45) * cell;
      const pz = z + between(-0.45, 0.45) * cell;
      if (insideHeart(px * 1.015, HEART_Z + (pz - HEART_Z) * 1.015)) {
        plant(pick(HEART_MIX), px, pz, 0);
        // Rumput & lavender menyelip; hanya tumbuh saat kamera turun.
        if (rnd() < 0.14) plant(rnd() < 0.5 ? "lavender" : "rumput", px + 0.3, pz + 0.2, 0.5);
      }
    }
  }
  // Bingkai hati: daisy & bunga putih dua lapis.
  for (const p of heartOutline(0.78)) {
    plant(rnd() < 0.72 ? "daisy" : "putih", p.x + between(-0.15, 0.15), p.z + between(-0.15, 0.15), 0, 1.02);
    if (rnd() < 0.7) plant(rnd() < 0.5 ? "daisy" : "putih", p.x * 1.035 + between(-0.3, 0.3), HEART_Z + (p.z - HEART_Z) * 1.035 + between(-0.3, 0.3), 0, 0.8);
  }
  // Padang di luar hati: beberapa kuntum tampak dari atas, sisanya tumbuh kemudian.
  const wide = 1.12 / Math.sqrt(density);
  for (let z = 24; z > -66; z -= wide) {
    const reach = 24 + (24 - z) * 0.34;
    for (let x = -reach; x < reach; x += wide * (1 + Math.max(0, -z - 24) * 0.012)) {
      const px = x + between(-0.5, 0.5) * wide;
      const pz = z + between(-0.5, 0.5) * wide;
      if (insideHeart(px * 0.94, HEART_Z + (pz - HEART_Z) * 0.94)) continue;
      const early = rnd() < 0.13;
      plant(pick(FIELD_MIX), px, pz, early ? 0 : between(0.15, 1), early ? 0.7 : 1 + Math.max(0, -pz - 24) * 0.006);
    }
  }
  // Hamparan pendek di sepanjang jalan, supaya bagian bawah layar tidak kosong.
  const gap = 0.46;
  for (let z = 19; z > -30; z -= gap) {
    for (let dx = -2.6; dx <= 2.6; dx += gap) {
      if (rnd() < 0.3) continue;
      const pz = z + between(-0.5, 0.5) * gap;
      const px = pathX(pz) + dx + between(-0.5, 0.5) * gap;
      plant(rnd() < 0.2 ? "rumput" : pick(HEART_MIX), px, pz, between(0.3, 1), between(0.7, 1.1), true);
    }
  }
  // Bunga liar yang tersebar di rumput, terlihat saat kebun dipandang dari atas.
  for (let i = 0; i < 420 * density; i++) {
    const x = between(-62, 62);
    const z = between(-40, 23);
    if (!insideHeart(x * 0.9, HEART_Z + (z - HEART_Z) * 0.9)) plant(pick(HEART_MIX), x, z, 0, 0.75);
  }
  // Dekat dulu: bunga depan menutupi yang belakang sehingga GPU bekerja lebih ringan.
  for (const p of PLANTS) beds[p].sort((a, b) => b.z - a.z);
  return beds;
}
