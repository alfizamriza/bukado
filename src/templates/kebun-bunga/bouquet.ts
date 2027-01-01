import { mulberry32 } from "./layout";

/* Merangkai buket dari gambar bunga. Hasilnya dipakai di taman 3D dan di kartu buket. */

export const BLOOMS = ["peony", "poppy", "daisy", "kosmos", "kuning", "biru", "putih", "lavender"] as const;
export type Bloom = (typeof BLOOMS)[number];
export type Stem = { bloom: Bloom; count: number };
export type Ribbon = "ungu" | "merahmuda" | "merah" | "biru" | "krem";

export const BLOOM_INFO: Record<Bloom, { name: string; meaning: string }> = {
  peony: { name: "Peony", meaning: "kebahagiaan yang panjang" },
  poppy: { name: "Poppy", meaning: "kenangan yang dijaga" },
  daisy: { name: "Daisy", meaning: "cinta yang jujur" },
  kosmos: { name: "Kosmos", meaning: "hati yang selaras" },
  kuning: { name: "Buttercup", meaning: "tawa yang menular" },
  biru: { name: "Forget-me-not", meaning: "jangan lupakan aku" },
  putih: { name: "Melati", meaning: "ketulusan" },
  lavender: { name: "Lavender", meaning: "ketenangan di dekatmu" },
};

const PRESETS: Record<string, Stem[]> = {
  manis: [{ bloom: "peony", count: 4 }, { bloom: "kosmos", count: 4 }, { bloom: "putih", count: 3 }, { bloom: "lavender", count: 2 }],
  hangat: [{ bloom: "poppy", count: 4 }, { bloom: "kuning", count: 4 }, { bloom: "daisy", count: 4 }],
  teduh: [{ bloom: "biru", count: 5 }, { bloom: "daisy", count: 3 }, { bloom: "lavender", count: 4 }, { bloom: "putih", count: 2 }],
};

const RIBBON: Record<Ribbon, string> = { ungu: "#a77ae0", merahmuda: "#f07fa2", merah: "#dd4148", biru: "#6b9ff0", krem: "#f0dcae" };
const SIZE: Record<Bloom, number> = { peony: 1.12, poppy: 1.08, daisy: 0.92, kosmos: 0.98, kuning: 0.86, biru: 0.78, putih: 0.9, lavender: 1.35 };

const isBloom = (v: unknown): v is Bloom => BLOOMS.includes(v as Bloom);

/** Isi editor → daftar tangkai. Rangkaian sendiri yang masih kosong memakai buket "manis". */
export function resolveStems(choice: string, items: { bunga?: unknown; jumlah?: unknown }[]): Stem[] {
  if (choice !== "rangkai") return PRESETS[choice] ?? PRESETS.manis!;
  const sum = new Map<Bloom, number>();
  for (const it of items) {
    if (!isBloom(it.bunga)) continue;
    const n = Math.min(5, Math.max(1, Number.parseInt(String(it.jumlah), 10) || 1));
    sum.set(it.bunga, Math.min(8, (sum.get(it.bunga) ?? 0) + n));
  }
  return sum.size ? [...sum].map(([bloom, count]) => ({ bloom, count })) : PRESETS.manis!;
}

export type Placed = { bloom: Bloom; x: number; y: number; size: number; rot: number };

/** Susun kepala bunga menjadi kubah: selang-seling jenis, yang belakang digambar dulu. */
export function arrange(stems: Stem[]): Placed[] {
  const rnd = mulberry32(stems.reduce((a, s, i) => a + s.count * (i + 3) * 31 + BLOOMS.indexOf(s.bloom) * 7, 11));
  const left = stems.filter((s) => s.bloom !== "lavender").map((s) => ({ ...s }));
  const queue: Bloom[] = [];
  while (left.some((s) => s.count > 0)) for (const s of left) if (s.count-- > 0) queue.push(s.bloom);
  const n = queue.length;
  // Sedikit bunga → lebih besar, supaya buket tetap penuh.
  const base = Math.min(0.44, 0.95 / Math.sqrt(Math.max(4, n) * 0.95));
  const heads = queue.map((bloom, i): Placed => {
    const t = Math.sqrt((i + 0.35) / n);
    const a = i * 2.39996 + 0.6;
    return { bloom, x: Math.cos(a) * t * 0.36, y: Math.sin(a) * t * 0.27 - 0.02, size: base * SIZE[bloom] * (1 - t * 0.12), rot: rnd() * Math.PI * 2 };
  });
  const sprays = stems.find((s) => s.bloom === "lavender")?.count ?? 0;
  const lavender = Array.from({ length: sprays }, (_, i): Placed => {
    const k = sprays === 1 ? 0.2 : (i / (sprays - 1)) * 2 - 1;
    return { bloom: "lavender", x: k * 0.33, y: -0.27 + Math.abs(k) * 0.12, size: 0.46, rot: k * 0.75 };
  });
  return [...lavender, ...heads.reverse()];
}

export type BouquetArt = Record<Bloom | "daun" | "pita", HTMLImageElement>;

export function drawBouquet(art: BouquetArt, stems: Stem[], ribbon: string, size = 768): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const S = size;
  const cx = S / 2;
  const cy = S * 0.39;
  const sprite = (img: CanvasImageSource, x: number, y: number, s: number, rot: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.drawImage(img, -s / 2, -s / 2, s, s);
    ctx.restore();
  };

  // Sisakan tepi supaya lavender dan daun terluar tidak terpotong.
  ctx.translate(S * 0.07, S * 0.13);
  ctx.scale(0.86, 0.86);

  // Tangkai menyatu di ikatan pita lalu mekar lagi di bawahnya.
  ctx.lineCap = "round";
  for (let i = 0; i < 15; i++) {
    const k = (i / 14) * 2 - 1;
    ctx.strokeStyle = ["#6f9a5c", "#86b06b", "#5c8550"][i % 3]!;
    ctx.lineWidth = S * 0.0115;
    ctx.beginPath();
    ctx.moveTo(cx + k * S * 0.22, cy + S * 0.1);
    ctx.quadraticCurveTo(cx + k * S * 0.05, S * 0.62, cx + k * S * 0.018, S * 0.71);
    ctx.quadraticCurveTo(cx - k * S * 0.03, S * 0.8, cx - k * S * 0.13, S * (0.95 - Math.abs(k) * 0.03));
    ctx.stroke();
  }
  // Dedaunan mengelilingi kubah bunga.
  for (let i = 0; i < 13; i++) {
    const a = -Math.PI * 1.13 + (i / 12) * Math.PI * 1.26;
    sprite(art.daun, cx + Math.cos(a) * S * 0.3, cy + Math.sin(a) * S * 0.22, S * 0.27, a + Math.PI / 2);
  }
  ctx.shadowColor = "rgba(70, 35, 70, 0.32)";
  ctx.shadowBlur = S * 0.014;
  ctx.shadowOffsetY = S * 0.006;
  for (const p of arrange(stems)) sprite(art[p.bloom], cx + p.x * S, cy + p.y * S, p.size * S, p.rot);

  // Pita putih diwarnai tanpa menghilangkan goresan pensilnya.
  const pw = S * 0.44;
  const ph = (pw * art.pita.height) / art.pita.width;
  const tint = document.createElement("canvas");
  tint.width = Math.round(pw);
  tint.height = Math.round(ph);
  const tx = tint.getContext("2d")!;
  tx.drawImage(art.pita, 0, 0, tint.width, tint.height);
  tx.globalCompositeOperation = "multiply";
  tx.fillStyle = RIBBON[ribbon as Ribbon] ?? RIBBON.ungu;
  tx.fillRect(0, 0, tint.width, tint.height);
  tx.globalCompositeOperation = "destination-in";
  tx.drawImage(art.pita, 0, 0, tint.width, tint.height);
  ctx.drawImage(tint, cx - pw / 2, S * 0.7 - ph * 0.31);
  return canvas;
}
