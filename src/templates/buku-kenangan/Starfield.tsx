"use client";

import { useEffect, useRef } from "react";

/** Langit berbintang berkelip (canvas, ringan; berhenti saat gerak dikurangi). */
export function Starfield({ density = 1 }: { density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const x = c?.getContext("2d");
    if (!c || !x) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stars: { x: number; y: number; r: number; p: number; s: number }[] = [];
    let raf = 0;
    const size = () => {
      const d = Math.min(2, devicePixelRatio || 1);
      const w = c.clientWidth;
      const h = c.clientHeight;
      c.width = w * d;
      c.height = h * d;
      x.setTransform(d, 0, 0, d, 0, 0);
      const n = Math.round(((w * h) / 2600) * density);
      stars = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.3 + 0.3, p: Math.random() * 6.3, s: Math.random() * 0.03 + 0.008 }));
    };
    const draw = (t: number) => {
      x.clearRect(0, 0, c.clientWidth, c.clientHeight);
      for (const s of stars) {
        const a = reduce ? 0.8 : 0.35 + 0.65 * Math.abs(Math.sin(s.p + t * s.s * 0.06));
        x.globalAlpha = a;
        x.fillStyle = s.r > 1.2 ? "#fff3c4" : "#ffffff";
        x.beginPath();
        x.arc(s.x, s.y, s.r, 0, 6.3);
        x.fill();
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    size();
    raf = requestAnimationFrame(draw);
    const ro = new ResizeObserver(size);
    ro.observe(c);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [density]);
  return <canvas ref={ref} className="bk-starfield" aria-hidden="true" />;
}
