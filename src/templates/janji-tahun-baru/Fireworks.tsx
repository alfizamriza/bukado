"use client";

import { useEffect, useRef } from "react";

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; hue: number; size: number };
type Rocket = { x: number; y: number; vy: number; targetY: number; hue: number };

/**
 * Kembang api kanvas 2D (lapisan di atas Warp Field). Roket naik dari bawah,
 * pecah jadi percikan ber-gravitasi dengan jejak bercahaya (komposit "lighter").
 * `burstEveryMs` mengatur kepadatan; animasi berhenti saat tab tersembunyi dan
 * jauh lebih jarang untuk pengguna yang memilih gerak dikurangi.
 */
export function Fireworks({ active = true, burstEveryMs = 900, className }: { active?: boolean; burstEveryMs?: number; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return undefined;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const every = reduce ? burstEveryMs * 3 : burstEveryMs;
    const sparks: Spark[] = [];
    const rockets: Rocket[] = [];
    let w = 0;
    let h = 0;
    let dpr = 1;
    let frame = 0;
    let last = 0;
    let nextLaunch = 0;

    const fit = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);

    const burst = (x: number, y: number, hue: number) => {
      const count = reduce ? 40 : Math.round(70 + Math.random() * 50);
      const power = Math.min(w, h) * (0.0042 + Math.random() * 0.0022);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.2;
        const s = power * (0.55 + Math.random() * 0.45);
        sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: 1.1 + Math.random() * 0.9, hue: hue + (Math.random() - 0.5) * 30, size: 1.2 + Math.random() * 1.4 });
      }
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      // Jejak: pudarkan frame lama alih-alih menghapus penuh.
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";

      const rocketG = h * 0.9;
      if (activeRef.current && now >= nextLaunch) {
        nextLaunch = now + every * (0.6 + Math.random() * 0.8);
        const targetY = h * (0.12 + Math.random() * 0.33);
        // Kecepatan awal tepat untuk berhenti (lalu meledak) di ketinggian target.
        rockets.push({ x: w * (0.15 + Math.random() * 0.7), y: h + 10, vy: -Math.sqrt(2 * rocketG * (h + 10 - targetY)), targetY, hue: [140, 45, 330, 200, 20][Math.floor(Math.random() * 5)]! });
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]!;
        r.y += r.vy * dt;
        r.vy += rocketG * dt;
        ctx.fillStyle = `hsla(${r.hue},100%,80%,0.9)`;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
        if (r.vy >= 0 || r.y <= r.targetY) {
          burst(r.x, r.y, r.hue);
          rockets.splice(i, 1);
        }
      }

      const g = h * 0.22;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]!;
        s.life += dt;
        if (s.life >= s.max) {
          sparks.splice(i, 1);
          continue;
        }
        s.vx *= 0.985;
        s.vy = s.vy * 0.985 + g * dt * 0.016;
        s.x += s.vx * dt * 60;
        s.y += s.vy * dt * 60;
        const k = 1 - s.life / s.max;
        ctx.fillStyle = `hsla(${s.hue},100%,${55 + k * 25}%,${k})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (0.6 + k * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }

      if (!document.hidden && (activeRef.current || sparks.length || rockets.length)) frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (!frame && !document.hidden) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    };
    const onVisibility = () => (document.hidden ? (cancelAnimationFrame(frame), (frame = 0)) : start());
    document.addEventListener("visibilitychange", onVisibility);
    start();
    const restart = setInterval(() => activeRef.current && start(), 500);

    return () => {
      cancelAnimationFrame(frame);
      clearInterval(restart);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [burstEveryMs]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />;
}
