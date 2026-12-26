"use client";

import { useEffect, useMemo, useState } from "react";
import { parseCoords } from "@/lib/coords";
import { WORLD_LAND } from "./worldLand";
import { MAP_H, MAP_W, project } from "./worldMath";

export type Place = { nama?: string; koordinat?: string; waktu?: string; cerita?: string; gambar?: string };

/** Area peta yang ditampilkan: kotak di sekitar semua pin (minimal 320×160), rasio 2:1. */
function viewBoxFor(points: { x: number; y: number }[]) {
  if (!points.length) return { x: 0, y: 0, w: MAP_W, h: MAP_H };
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const pad = 70;
  let w = Math.max(320, Math.max(...xs) - Math.min(...xs) + pad * 2);
  let h = Math.max(160, Math.max(...ys) - Math.min(...ys) + pad * 2.4);
  if (w / h > 2) h = w / 2;
  else w = h * 2;
  w = Math.min(w, MAP_W);
  h = Math.min(h, MAP_H);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2 - 18; // sisakan ruang polaroid di atas pin
  const x = Math.min(Math.max(cx - w / 2, 0), MAP_W - w);
  const y = Math.min(Math.max(cy - h / 2, 0), MAP_H - h);
  return { x, y, w, h };
}

/**
 * Peta dunia: pin di koordinat tiap tempat, rute putus-putus sesuai urutan,
 * polaroid foto melayang di atas pin, kartu cerita, dan tur otomatis.
 */
export function WorldMap({ title, places, onNext }: { title: string; places: Place[]; onNext: () => void }) {
  const pts = useMemo(
    () =>
      places.flatMap((p) => {
        const c = parseCoords(p.koordinat ?? "");
        return c ? [{ ...p, ...project(c.lat, c.lng) }] : [];
      }),
    [places],
  );
  const [active, setActive] = useState(0);
  const [tour, setTour] = useState(true);

  useEffect(() => {
    if (!tour || pts.length < 2) return;
    const t = setInterval(() => setActive((a) => (a + 1) % pts.length), 2600);
    return () => clearInterval(t);
  }, [tour, pts.length]);

  const vb = viewBoxFor(pts);
  const cur = pts[Math.min(active, pts.length - 1)];
  const route = pts.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
  const pick = (i: number) => {
    setTour(false);
    setActive(i);
  };

  return (
    <div className="pb-stage">
      <div className="pb-map">
        <h2 className="pb-title">{title || "jejak kita di dunia"}</h2>
        <div className="pb-map-stage">
          <svg viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} className="pb-map-svg" role="img" aria-label="Peta dunia tempat-tempat kita">
            {Array.from({ length: 17 }, (_, i) => (
              <line key={`v${i}`} x1={i * 62.5} y1="0" x2={i * 62.5} y2={MAP_H} className="pb-grid" />
            ))}
            {Array.from({ length: 9 }, (_, i) => (
              <line key={`h${i}`} x1="0" y1={i * 62.5} x2={MAP_W} y2={i * 62.5} className="pb-grid" />
            ))}
            <path d={WORLD_LAND} className="pb-land" />
            {pts.length > 1 ? <path d={route} className="pb-route" /> : null}
            {pts.map((p, i) => (
              <g
                key={i}
                className={`pb-pin-dot${i === active ? " on" : ""}`}
                transform={`translate(${p.x} ${p.y})`}
                role="button"
                tabIndex={0}
                aria-label={`${p.nama ?? "Tempat"}${p.waktu ? `, ${p.waktu}` : ""}`}
                onClick={() => pick(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    pick(i);
                  }
                }}
              >
                <circle r={Math.max(3.5, vb.w / 140)} />
              </g>
            ))}
          </svg>
          <div className="pb-polas">
            {pts.map((p, i) => (
              <button
                key={i}
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                className={`pb-pola${i === active ? " on" : ""}`}
                style={{
                  left: `${((p.x - vb.x) / vb.w) * 100}%`,
                  top: `${((p.y - vb.y) / vb.h) * 100}%`,
                  ["--r" as string]: `${(i % 2 ? 1 : -1) * (3 + (i % 3) * 2)}deg`,
                  animationDelay: `${-i * 0.8}s`,
                }}
                onClick={() => pick(i)}
              >
                <span className="pb-pola-card">
                  <Photo src={p.gambar} i={i} />
                  <span className="pb-pola-cap">{p.nama}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
        {cur ? (
          <div key={active} className="pb-map-card" aria-live="polite">
            <span className="ph pb-pola-card">
              <Photo src={cur.gambar} i={active} alt={cur.nama} />
            </span>
            <div>
              <p className="when">{cur.waktu}</p>
              <h3>{cur.nama}</h3>
              <p>{cur.cerita}</p>
            </div>
          </div>
        ) : (
          <p className="pb-hint">Belum ada tempat dengan koordinat.</p>
        )}
        <div className="pb-row">
          {pts.length > 1 ? (
            <>
              <button type="button" className="pb-round" aria-label="Tempat sebelumnya" onClick={() => pick((active - 1 + pts.length) % pts.length)}>
                ‹
              </button>
              <button type="button" className="pb-btn ghost" aria-pressed={tour} onClick={() => setTour((t) => !t)}>
                {tour ? "Jeda tur" : "Putar tur ▶"}
              </button>
              <button type="button" className="pb-round" aria-label="Tempat berikutnya" onClick={() => pick((active + 1) % pts.length)}>
                ›
              </button>
            </>
          ) : null}
          <button type="button" className="pb-btn" onClick={onNext}>
            Lanjut ▸
          </button>
        </div>
      </div>
    </div>
  );
}

/** Foto tempat, atau ilustrasi pengganti hitam-putih bila belum diunggah. */
export function Photo({ src, i, alt }: { src?: string; i: number; alt?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- foto Storage milik user, sudah dikompres saat unggah
    return <img src={src} alt={alt ?? ""} loading="lazy" decoding="async" draggable={false} />;
  }
  const tone = ["#cfc7bd", "#b9b0a6", "#d8d1c8", "#a9a198"][i % 4];
  return (
    <svg viewBox="0 0 40 50" preserveAspectRatio="xMidYMid slice" role={alt ? "img" : undefined} aria-label={alt ? `${alt} (contoh)` : undefined}>
      <rect width="40" height="50" fill={tone} />
      <circle cx={10 + ((i * 9) % 20)} cy="14" r="5" fill="#f4f1ea" />
      <path d="M0 40q10-8 20-3t20-4V50H0z" fill="#6f675f" />
      <g fill="#2a2420">
        <circle cx="16" cy="31" r="2.2" />
        <rect x="14" y="33" width="4" height="9" rx="2" />
        <circle cx="24" cy="31" r="2.2" />
        <rect x="22" y="33" width="4" height="9" rx="2" />
      </g>
    </svg>
  );
}
