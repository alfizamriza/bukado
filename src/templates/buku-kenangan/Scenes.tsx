"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

export type Slide = { teks: string; ilustrasi: string; suasana: string };

const MOOD: Record<string, { bg: string; ink: string; glow: string }> = {
  malam: { bg: "radial-gradient(120% 90% at 50% 40%, #2c3a8f 0%, #141a4a 55%, #070a1f 100%)", ink: "#e8f0ff", glow: "#8fd0ff" },
  senja: { bg: "radial-gradient(120% 90% at 50% 45%, #7a3d12 0%, #3e1d0b 55%, #160803 100%)", ink: "#fff1dc", glow: "#ffad4d" },
  mawar: { bg: "radial-gradient(120% 90% at 50% 45%, #8e2440 0%, #4c0f22 55%, #1c040c 100%)", ink: "#ffe6ee", glow: "#ff8fb0" },
  ungu: { bg: "radial-gradient(120% 90% at 50% 45%, #4b2a7a 0%, #26143f 55%, #0e0619 100%)", ink: "#f3e9ff", glow: "#c9a4ff" },
  hutan: { bg: "radial-gradient(120% 90% at 50% 45%, #1f5a50 0%, #0f2f2a 55%, #041210 100%)", ink: "#e6fff7", glow: "#6ff2d0" },
  emas: { bg: "radial-gradient(120% 90% at 50% 40%, #b98a2e 0%, #6e4c14 55%, #2a1a04 100%)", ink: "#fff7de", glow: "#ffe08a" },
};

const SLIDE_MS = 6500;

/**
 * Adegan layar penuh bergaya garis kapur bercahaya. Ketuk kanan = lanjut,
 * kiri = mundur, tahan = jeda. Berjalan otomatis seperti story.
 */
export function Scenes({ slides, onDone }: { slides: Slide[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const holdAt = useRef(0);
  const elapsedRef = useRef(0);
  useEffect(() => {
    elapsedRef.current = elapsed;
  }, [elapsed]);
  const slide = slides[i];

  const go = useCallback(
    (d: number) => {
      setElapsed(0);
      setI((cur) => {
        const n = cur + d;
        if (n >= slides.length) {
          onDone();
          return cur;
        }
        return Math.max(0, n);
      });
    },
    [slides.length, onDone],
  );

  useEffect(() => {
    if (paused) return;
    let acc = elapsedRef.current;
    let last = performance.now();
    let raf = 0;
    const loop = (t: number) => {
      const dt = t - last;
      last = t;
      acc += dt;
      if (acc >= SLIDE_MS) {
        go(1);
        return;
      }
      setElapsed(acc);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
     
  }, [paused, i, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Escape") onDone();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [go, onDone]);

  if (!slide) return null;
  const mood = MOOD[slide.suasana] ?? MOOD.malam!;
  const words = slide.teks.split(/\s+/).filter(Boolean);
  const half = Math.ceil(words.length / 2);

  return (
    <div
      className="bk-scenes"
      style={{ background: mood.bg, color: mood.ink, ["--glow" as string]: mood.glow }}
      onPointerDown={() => {
        holdAt.current = performance.now();
        setPaused(true);
      }}
      onPointerUp={(e) => {
        setPaused(false);
        if (performance.now() - holdAt.current > 350) return; // tahan = jeda saja
        const r = e.currentTarget.getBoundingClientRect();
        go(e.clientX - r.left > r.width * 0.33 ? 1 : -1);
      }}
      onPointerLeave={() => setPaused(false)}
      role="region"
      aria-roledescription="cerita"
      aria-label={`Adegan ${i + 1} dari ${slides.length}`}
    >
      <div className="bk-progress" aria-hidden="true">
        {slides.map((_, k) => (
          <i key={k}>
            <b style={{ width: k < i ? "100%" : k === i ? `${Math.min(100, (elapsed / SLIDE_MS) * 100)}%` : "0%" }} />
          </i>
        ))}
      </div>
      <button
        type="button"
        className="bk-skip"
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onClick={onDone}
      >
        Lewati ›
      </button>

      <div key={i} className="bk-scene">
        <div className="bk-grain" aria-hidden="true" />
        <svg className="bk-illus" viewBox="0 0 400 300" aria-hidden="true">
          <defs>
            <filter id="bk-chalk" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="3" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" />
            </filter>
          </defs>
          <g filter="url(#bk-chalk)" className="bk-draw">
            {ILLUS[slide.ilustrasi] ?? ILLUS.bintang}
          </g>
        </svg>
        <p className="bk-chalk-text top">
          {words.slice(0, half).map((w, k) => (
            <span key={k} style={{ animationDelay: `${0.5 + k * 0.28}s` }}>
              {w}
            </span>
          ))}
        </p>
        <p className="bk-chalk-text bottom">
          {words.slice(half).map((w, k) => (
            <span key={k} style={{ animationDelay: `${0.5 + (half + k) * 0.28}s` }}>
              {w}
            </span>
          ))}
        </p>
      </div>
      <p className="bk-tap-hint" aria-hidden="true">
        ketuk untuk lanjut · tahan untuk jeda
      </p>
    </div>
  );
}

/* Ilustrasi garis (pathLength=1 agar animasi menggambar seragam). */
const S = { pathLength: 1 } as const;
const ILLUS: Record<string, ReactNode> = {
  tangan: (
    <>
      <circle cx="200" cy="150" r="56" className="soft" {...S} />
      <circle cx="200" cy="150" r="9" className="fill" />
      {Array.from({ length: 14 }, (_, k) => {
        const a = (k / 14) * Math.PI * 2;
        return <line key={k} x1={200 + Math.cos(a) * 14} y1={150 + Math.sin(a) * 14} x2={200 + Math.cos(a) * (k % 2 ? 70 : 110)} y2={150 + Math.sin(a) * (k % 2 ? 70 : 110)} className="ray" {...S} />;
      })}
      <path d="M20 190c40-6 70-20 104-34 14-6 30-10 44-8M60 170c20-10 44-26 70-32m-58 44c22-6 46-14 72-26m-70 46c26-4 50-10 74-20" {...S} />
      <path d="M380 190c-40-6-70-20-104-34-14-6-30-10-44-8M340 170c-20-10-44-26-70-32m58 44c-22-6-46-14-72-26m70 46c-26-4-50-10-74-20" {...S} />
    </>
  ),
  hati: (
    <>
      <path d="M150 300c-6-60 4-110 50-130s92 30 92 80c0 20-4 36-8 50" className="soft" {...S} />
      <circle cx="210" cy="110" r="40" className="soft" {...S} />
      <path d="M210 230c-46-30-62-56-50-78 10-18 36-16 50 4 14-20 40-22 50-4 12 22-4 48-50 78z" className="hot" {...S} />
      {Array.from({ length: 10 }, (_, k) => {
        const a = (k / 10) * Math.PI * 2;
        return <line key={k} x1={210 + Math.cos(a) * 64} y1={185 + Math.sin(a) * 64} x2={210 + Math.cos(a) * 92} y2={185 + Math.sin(a) * 92} className="ray" {...S} />;
      })}
    </>
  ),
  bulan: (
    <>
      <circle cx="250" cy="120" r="88" className="soft" {...S} />
      <circle cx="250" cy="120" r="74" {...S} />
      <path d="M210 100q8-6 14 2M262 150q10-4 16 4M240 80q6 2 8 8" className="soft" {...S} />
      <path d="M0 270q90-46 180-24t220-10" {...S} />
      <path d="M96 246c0-14 6-22 12-22s10 8 10 18c6-10 18-12 22-2 4 8-2 18-10 26" {...S} />
      <circle cx="108" cy="214" r="9" {...S} />
      <circle cx="132" cy="220" r="8" {...S} />
    </>
  ),
  jampasir: (
    <>
      <path d="M140 40h120M140 260h120" {...S} />
      <path d="M154 40c0 70 40 84 40 110s-40 40-40 110M246 40c0 70-40 84-40 110s40 40 40 110" {...S} />
      <path d="M170 92h60q-10 30-30 42-20-12-30-42z" className="hot" {...S} />
      <path d="M200 150v70" className="hot dash" {...S} />
      <path d="M166 250q34-36 68 0z" className="hot" {...S} />
    </>
  ),
  bintang: (
    <>
      {Array.from({ length: 4 }, (_, k) => (
        <g key={k}>
          <line x1={370 - k * 78} y1={24 + (k % 2) * 46 + k * 14} x2={290 - k * 78} y2={74 + (k % 2) * 46 + k * 14} className="trail" {...S} />
          <circle cx={370 - k * 78} cy={24 + (k % 2) * 46 + k * 14} r="4" className="fill" />
        </g>
      ))}
      <path d="M0 270h40v-30h20v30h30v-50h24v50h20v-22h30v22h36v-40h26v40h40v-28h22v28h40v-36h26v36h46" {...S} />
      <path d="M150 262c0-12 6-18 10-18s8 6 8 14c4-8 14-8 16 0" className="soft" {...S} />
    </>
  ),
  matahari: (
    <>
      <circle cx="90" cy="80" r="40" className="hot" {...S} />
      {Array.from({ length: 12 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2;
        return <line key={k} x1={90 + Math.cos(a) * 52} y1={80 + Math.sin(a) * 52} x2={90 + Math.cos(a) * 140} y2={80 + Math.sin(a) * 140} className="ray" {...S} />;
      })}
      <path d="M150 210c0-26 26-40 48-30 8-26 52-30 64-2 26-6 46 14 40 36H150z" {...S} />
      <path d="M40 270c0-18 18-28 34-20 6-18 36-20 44-2 18-4 32 10 28 26H40z" className="soft" {...S} />
    </>
  ),
};
