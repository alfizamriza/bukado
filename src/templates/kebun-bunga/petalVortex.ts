import { clamp01, mulberry32 } from "./layout";

/*
 * Pusaran kelopak (Canvas 2D) di balik foto-foto. Cincin teks dan kelopak
 * berputar berlawanan arah, larut menjadi serpihan di dekat pointer, dan
 * tersedot ke titik yang diketuk lalu tersusun lagi.
 */

type Ring = { radius: number; speed: number; offset: number; bitmap: HTMLCanvasElement; size: number };
type Dust = { x: number; y: number; vx: number; vy: number; size: number; life: number; max: number; spin: number; color: string };
type Vortex = { suck: (x: number, y: number) => void; dispose: () => void };

const COLORS = ["#fff3f6", "#f7b3c0", "#f2899f", "#d9c2f5", "#fbe08a", "#b3d4fb"];
const SUCK_MS = 920;
const MAX_DUST = 420;

function petal(ctx: CanvasRenderingContext2D, s: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, s);
  ctx.bezierCurveTo(-s * 1.05, s * 0.1, -s * 0.7, -s, 0, -s * 0.72);
  ctx.bezierCurveTo(s * 0.7, -s, s * 1.05, s * 0.1, 0, s);
  ctx.fill();
}

export function createPetalVortex(canvas: HTMLCanvasElement, phrase: string, font: string): Vortex {
  const maybe = canvas.getContext("2d");
  if (!maybe) return { suck: () => undefined, dispose: () => undefined };
  const ctx = maybe;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const letters = [...`${phrase} · `];
  let W = 1;
  let H = 1;
  let rings: Ring[] = [];
  let dust: Dust[] = [];
  let raf = 0;
  let last = performance.now();
  let dissolve = 0;
  let suckStart = -1;
  const pointer = { x: 0, y: 0, on: false };
  const sink = { x: 0, y: 0 };

  const build = () => {
    const box = canvas.getBoundingClientRect();
    W = Math.max(1, box.width);
    H = Math.max(1, box.height);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const rnd = mulberry32(21);
    const limit = Math.min(Math.hypot(W, H) / 2 + 40, 900);
    rings = [];
    let i = 0;
    for (let radius = Math.max(40, Math.min(W, H) * 0.12); radius < limit; radius *= 1.24, i++) {
      const fs = Math.min(24, 12 + radius * 0.02);
      const size = Math.ceil((radius + fs * 2) * 2);
      const bitmap = document.createElement("canvas");
      bitmap.width = bitmap.height = Math.ceil(size * dpr);
      const g = bitmap.getContext("2d");
      if (!g) break;
      g.scale(dpr, dpr);
      g.translate(size / 2, size / 2);
      g.font = `italic ${fs}px ${font}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.globalAlpha = Math.min(0.9, 0.4 + (radius / limit) * 0.6);
      // Cincin teks hanya memuat kalimat utuh; yang terlalu kecil diisi kelopak.
      const repeats = Math.floor((Math.PI * 2 * radius) / (fs * 0.66 * letters.length));
      const words = i % 2 === 1 && repeats > 0;
      const count = words ? repeats * letters.length : Math.max(6, Math.floor((Math.PI * 2 * radius) / (fs * 1.7)));
      for (let n = 0; n < count; n++) {
        const a = (n / count) * Math.PI * 2;
        g.save();
        g.translate(Math.cos(a) * radius, Math.sin(a) * radius);
        g.rotate(a + Math.PI / 2 + (words ? 0 : (rnd() - 0.5) * 1.4));
        if (words) {
          g.fillStyle = "#fffaf6";
          g.fillText(letters[n % letters.length]!, 0, 0);
        } else petal(g, fs * (0.34 + rnd() * 0.26), COLORS[Math.floor(rnd() * COLORS.length)]!);
        g.restore();
      }
      rings.push({ radius, speed: (words ? 1 : -1) * (0.05 + 40 / (radius + 60)) * 0.32, offset: rnd() * 6.28, bitmap, size });
    }
  };

  const spawn = (x: number, y: number, burst: number) => {
    if (dust.length >= MAX_DUST) return;
    const a = Math.random() * Math.PI * 2;
    const max = 600 + Math.random() * 800;
    dust.push({ x, y, vx: Math.cos(a) * burst, vy: Math.sin(a) * burst, size: 1.5 + Math.random() * 4, life: max, max, spin: Math.random() * 6.28, color: COLORS[Math.floor(Math.random() * COLORS.length)]! });
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(50, now - last);
    last = now;
    const t = now / 1000;
    const k = suckStart < 0 ? 0 : (now - suckStart) / SUCK_MS;
    // 0..1 menyedot, 1..2 tersusun kembali.
    const pull = suckStart < 0 ? 0 : k < 1 ? k * k : 1 - clamp01(k - 1) ** 0.6;
    if (k >= 2) suckStart = -1;
    dissolve += ((pointer.on && suckStart < 0 ? 1 : 0) - dissolve) * (1 - Math.exp(-dt / 140));

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2 + (sink.x - W / 2) * pull;
    const cy = H / 2 + (sink.y - H / 2) * pull;
    rings.forEach((r, i) => {
      const local = clamp01(pull * 1.5 - (i / rings.length) * 0.5);
      const s = (1 - local) * (1 + Math.sin(t * 0.5 + i) * 0.012);
      if (s < 0.01) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(r.offset + t * r.speed + local * 4);
      ctx.scale(s, s);
      ctx.globalAlpha = 1 - local * 0.6;
      ctx.drawImage(r.bitmap, -r.size / 2, -r.size / 2, r.size, r.size);
      ctx.restore();
    });

    const radius = Math.min(150, W * 0.24);
    if (dissolve > 0.02) {
      const g = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, radius);
      g.addColorStop(0, `rgba(0,0,0,${dissolve})`);
      g.addColorStop(0.55, `rgba(0,0,0,${dissolve * 0.8})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = g;
      ctx.fillRect(pointer.x - radius, pointer.y - radius, radius * 2, radius * 2);
      ctx.globalCompositeOperation = "source-over";
      for (let n = 0; n < 4; n++) {
        const a = Math.random() * Math.PI * 2;
        const d = radius * (0.35 + Math.random() * 0.55);
        spawn(pointer.x + Math.cos(a) * d, pointer.y + Math.sin(a) * d, 0.3 + Math.random());
      }
    }

    const step = dt / 16.7;
    dust = dust.filter((p) => (p.life -= dt) > 0);
    for (const p of dust) {
      if (suckStart >= 0 && k < 1) {
        const dx = sink.x - p.x;
        const dy = sink.y - p.y;
        const d = Math.max(12, Math.hypot(dx, dy));
        p.vx += ((dx / d) * 1.5 - (dy / d) * 0.9) * step;
        p.vy += ((dy / d) * 1.5 + (dx / d) * 0.9) * step;
        if (d < 18) p.life = 0;
      }
      p.vx *= 0.975;
      p.vy = p.vy * 0.975 + 0.012 * step;
      p.x += p.vx * step;
      p.y += p.vy * step;
      ctx.save();
      ctx.globalAlpha = clamp01((p.life / p.max) * 2);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin + t * 1.5);
      petal(ctx, p.size, p.color);
      ctx.restore();
    }
  };

  const move = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    pointer.x = e.clientX - b.left;
    pointer.y = e.clientY - b.top;
    pointer.on = true;
  };
  const leave = () => {
    pointer.on = false;
  };
  const lift = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") leave();
  };
  build();
  const ro = new ResizeObserver(build);
  ro.observe(canvas);
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerup", lift);
  window.addEventListener("pointercancel", leave);
  document.addEventListener("pointerleave", leave);
  raf = requestAnimationFrame(frame);

  return {
    suck(x, y) {
      if (suckStart >= 0) return;
      const b = canvas.getBoundingClientRect();
      sink.x = x - b.left;
      sink.y = y - b.top;
      for (let n = 0; n < 160; n++) spawn(Math.random() * W, Math.random() * H, 0.4);
      suckStart = performance.now();
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", lift);
      window.removeEventListener("pointercancel", leave);
      document.removeEventListener("pointerleave", leave);
    },
  };
}
