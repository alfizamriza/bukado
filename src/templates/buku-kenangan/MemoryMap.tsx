"use client";

import { useEffect, useState } from "react";

export type Place = { nama?: string; waktu?: string; cerita?: string; gambar?: string };

/** Posisi titik di peta ilustrasi (viewBox 400×280), dipakai berurutan. */
const PINS: [number, number][] = [
  [74, 92],
  [168, 64],
  [292, 88],
  [330, 190],
  [206, 206],
  [96, 200],
];
const LAND = [
  "M30 70q30-44 90-30q40 10 70-4q50-20 96 0q40 16 60 50q24 40-4 80q-30 46-90 50q-44 4-80 20q-50 22-96-4q-44-26-50-78q-4-50 4-84z",
  "M300 220q20-14 44-4q18 10 8 28q-14 18-40 10q-20-10-12-34z",
];

/**
 * Peta kenangan: jalur putus-putus menghubungkan tempat sesuai urutan.
 * Ketuk pin untuk membaca ceritanya, atau putar "perjalanan" otomatis.
 */
export function MemoryMap({ places }: { places: Place[] }) {
  const pts = places.slice(0, PINS.length).map((p, i) => ({ ...p, at: PINS[i]! }));
  const [active, setActive] = useState(0);
  const [tour, setTour] = useState(false);

  useEffect(() => {
    if (!tour) return;
    const t = setInterval(() => setActive((a) => (a + 1) % pts.length), 2600);
    return () => clearInterval(t);
  }, [tour, pts.length]);

  const path = pts.map((p, i) => `${i ? "L" : "M"}${p.at[0]} ${p.at[1]}`).join(" ");
  const cur = pts[active] ?? pts[0];

  return (
    <div className="bk-map">
      <div className="bk-map-stage">
      <svg viewBox="0 0 400 280" className="bk-map-svg" role="img" aria-label="Peta kenangan">
        <defs>
          <pattern id="bk-wave" width="24" height="12" patternUnits="userSpaceOnUse">
            <path d="M0 6q6-5 12 0t12 0" fill="none" stroke="currentColor" strokeOpacity=".12" />
          </pattern>
        </defs>
        <rect width="400" height="280" fill="url(#bk-wave)" />
        {LAND.map((d, i) => (
          <path key={i} d={d} className="bk-land" />
        ))}
        <path d={path} className="bk-route" pathLength={1} />
        {pts.map((p, i) => (
          <g
            key={i}
            className={`bk-pin${i === active ? " on" : ""}`}
            transform={`translate(${p.at[0]} ${p.at[1]})`}
            onClick={() => {
              setTour(false);
              setActive(i);
            }}
            role="button"
            tabIndex={0}
            aria-label={`${p.nama}${p.waktu ? `, ${p.waktu}` : ""}`}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setTour(false);
                setActive(i);
              }
            }}
          >
            <circle r="16" className="halo" />
            <path d="M0 6C-12-4-6-14 0-8c6-6 12 4 0 14z" transform="translate(0 -4) scale(1.3)" className="heart" />
            <text y="26" textAnchor="middle" className="bk-pin-label">
              {p.nama}
            </text>
          </g>
        ))}
      </svg>
      {/* Polaroid foto melayang di atas tiap pin (posisi persen mengikuti viewBox 400×280). */}
      <div className="bk-polas">
        {pts.map((p, i) => (
          <button
            key={i}
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            className={`bk-pola${i === active ? " on" : ""}`}
            style={{ left: `${(p.at[0] / 400) * 100}%`, top: `${(p.at[1] / 280) * 100}%`, ["--r" as string]: `${(i % 2 ? 1 : -1) * (4 + (i % 3) * 2)}deg`, animationDelay: `${-i * 0.9}s` }}
            onClick={() => {
              setTour(false);
              setActive(i);
            }}
          >
            <span className="bk-pola-card">
              <PolaPhoto src={p.gambar} i={i} />
              <span className="bk-pola-cap">{p.nama}</span>
            </span>
            <span className="bk-pola-string" />
          </button>
        ))}
      </div>
      </div>
      {cur ? (
        <div key={active} className="bk-map-card" aria-live="polite">
          <span className="bk-map-card-photo">
            <PolaPhoto src={cur.gambar} i={active} alt={cur.nama} />
          </span>
          <div>
            <p className="bk-map-when">{cur.waktu}</p>
            <h3>{cur.nama}</h3>
            <p>{cur.cerita}</p>
          </div>
        </div>
      ) : null}
      {pts.length > 1 ? (
        <div className="bk-map-actions">
          <button type="button" className="bk-round" onClick={() => setActive((a) => (a - 1 + pts.length) % pts.length)} aria-label="Tempat sebelumnya">
            ‹
          </button>
          <button type="button" className="bk-btn ghost" onClick={() => setTour((t) => !t)} aria-pressed={tour}>
            {tour ? "Jeda perjalanan" : "Putar perjalanan ▶"}
          </button>
          <button type="button" className="bk-round" onClick={() => setActive((a) => (a + 1) % pts.length)} aria-label="Tempat berikutnya">
            ›
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** Foto tempat, atau ilustrasi pengganti (langit & dua sosok) bila belum diunggah. */
function PolaPhoto({ src, i, alt }: { src?: string; i: number; alt?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- foto Storage milik user, sudah dikompres saat unggah
    return <img src={src} alt={alt ?? ""} loading="lazy" decoding="async" draggable={false} />;
  }
  const skies = [
    ["#ffc08f", "#ff8a8a"],
    ["#8fd3e8", "#f7d9b8"],
    ["#2b3570", "#7a5aa8"],
    ["#f8b7a0", "#b77cc0"],
    ["#bfe3f0", "#f6d8c8"],
    ["#ffd59a", "#e2683c"],
  ];
  const [a, b] = skies[i % skies.length]!;
  return (
    <svg viewBox="0 0 40 50" preserveAspectRatio="xMidYMid slice" role={alt ? "img" : undefined} aria-label={alt ? `${alt} (contoh)` : undefined}>
      <defs>
        <linearGradient id={`bk-pp${i}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="40" height="50" fill={`url(#bk-pp${i})`} />
      <circle cx={12 + (i * 7) % 18} cy="16" r="6" fill="#fff4cf" opacity=".9" />
      <path d="M0 38q10-7 20-2t20-3V50H0z" fill="#3d6b5a" opacity=".75" />
      <g fill="#2a1a24">
        <circle cx="17" cy="33" r="2" />
        <rect x="15.2" y="35" width="3.6" height="8" rx="1.8" />
        <circle cx="23" cy="33" r="2" />
        <rect x="21.2" y="35" width="3.6" height="8" rx="1.8" />
      </g>
      <path d="M20 31c-3-2-2-4 0-3c2-1 3 1 0 3z" fill="#e0335a" />
    </svg>
  );
}
