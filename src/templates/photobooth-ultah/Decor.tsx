"use client";

import { useEffect, useState } from "react";

/** Posisi bintang emas latar (persen layar), mengikuti nuansa korduroi berbintang. */
const STARS: [number, number, number][] = [
  [53, 8, 0], [25, 14, 1.2], [68, 22, 2.1], [10, 33, 0.6], [84, 38, 1.7], [42, 44, 2.8],
  [16, 61, 0.3], [58, 64, 1.4], [90, 70, 2.4], [33, 80, 0.9], [85, 88, 1.9], [6, 92, 2.6],
];

/** Bintang emas mengilap 3D kecil. */
export function GoldStar({ style }: { style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 40 40" style={style} aria-hidden="true">
      <defs>
        <radialGradient id="pb-gold" cx="38%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset=".35" stopColor="#f3dc9a" />
          <stop offset=".75" stopColor="#c99a3e" />
          <stop offset="1" stopColor="#8a6420" />
        </radialGradient>
      </defs>
      <path d="M20 3c1.4 0 2.2 6.6 3.8 9.4s9.6 2.2 10.2 3.6-5.8 5.6-6.6 8.6 3 9.6 1.8 10.6-7.4-3.6-9.2-3.6-8 4.6-9.2 3.6 2.6-7.6 1.8-10.6S5.4 17.4 6 16s8.6-.8 10.2-3.6S18.6 3 20 3z" fill="url(#pb-gold)" stroke="#7a561a" strokeWidth=".6" strokeLinejoin="round" />
      <path d="M14 14c2-1 4-1.4 5-4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".7" fill="none" />
    </svg>
  );
}

export function StarField() {
  return (
    <div className="pb-stars" aria-hidden="true">
      {STARS.map(([x, y, d], i) => (
        <GoldStar key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-d}s` }} />
      ))}
    </div>
  );
}

const FLOWER_COLORS = [
  ["#f2b233", "#c8281e"],
  ["#f4ead8", "#f2b233"],
  ["#c8281e", "#f4ead8"],
  ["#f6a5b8", "#f2b233"],
];

/** Bunga lima kelopak. */
export function Flower({ petal, core, style }: { petal: string; core: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="-20 -20 40 40" style={style} aria-hidden="true">
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-9" rx="6.2" ry="9.5" fill={petal} transform={`rotate(${a})`} />
      ))}
      <circle r="5.5" fill={core} />
      <circle r="2" cx="-1.5" cy="-1.5" fill="#fff" opacity=".45" />
    </svg>
  );
}

/**
 * Ledakan bunga berputar saat pindah tahap. Dipasang ulang (key) setiap
 * pergantian tahap, lalu melepas diri setelah animasi selesai.
 */
export function FlowerBurst() {
  const [alive, setAlive] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setAlive(false), 2200);
    return () => window.clearTimeout(t);
  }, []);
  if (!alive) return null;
  const n = 22;
  return (
    <div className="pb-burst" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const angle = (i / n) * Math.PI * 2 + (i % 2) * 0.2;
        const dist = 38 + ((i * 37) % 30);
        const [petal, core] = FLOWER_COLORS[i % FLOWER_COLORS.length]!;
        return (
          <Flower
            key={i}
            petal={petal!}
            core={core!}
            style={
              {
                "--s": `${28 + ((i * 13) % 34)}px`,
                "--x": `${Math.cos(angle) * dist}vw`,
                "--y": `${Math.sin(angle) * dist}vh`,
                "--r": `${(i % 2 ? 1 : -1) * (360 + ((i * 47) % 360))}deg`,
                "--d": `${(i % 5) * 0.05}s`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
