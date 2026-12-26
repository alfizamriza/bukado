"use client";

import { useEffect, useState } from "react";
import { Photo } from "./WorldMap";

export type ReelItem = { gambar?: string; keterangan?: string };

const BURST = Array.from({ length: 32 }, (_, i) => {
  const r = i % 2 ? 36 : 50;
  const a = (i / 32) * Math.PI * 2;
  return `${50 + Math.cos(a) * r},${50 + Math.sin(a) * r}`;
}).join(" ");

/**
 * Roda kenangan: piringan krem bergaya reel proyektor jadul, foto berjajar
 * melingkar. Putar untuk membawa foto ke penanda di atas; berputar sendiri
 * sampai disentuh.
 */
export function MemoryReel({
  label,
  title,
  month,
  top,
  bottom,
  items,
  onNext,
}: {
  label: string;
  title: string;
  month: string;
  top: string;
  bottom: string;
  items: ReelItem[];
  onNext: () => void;
}) {
  const n = items.length;
  const step = 360 / Math.max(n, 1);
  // Putaran kumulatif (bukan modulo) agar roda selalu berputar ke arah yang sama.
  const [turn, setTurn] = useState(0);
  const [auto, setAuto] = useState(true);
  const active = ((turn % n) + n) % n;

  useEffect(() => {
    if (!auto || n < 2) return;
    const t = window.setInterval(() => setTurn((v) => v + 1), 2400);
    return () => window.clearInterval(t);
  }, [auto, n]);

  const go = (d: number) => {
    setAuto(false);
    setTurn((v) => v + d);
  };
  const pick = (i: number) => {
    setAuto(false);
    // Jarak terpendek ke foto i.
    let d = (i - active) % n;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    setTurn((v) => v + d);
  };
  const cur = items[active];
  // Ukuran foto (persen diameter) menyesuaikan jumlah agar tidak bertumpuk; jari-jari tetap 37%.
  const RADIUS = 37;
  const size = Math.min(19, ((2 * Math.PI * RADIUS) / Math.max(n, 1)) * 0.74);
  /** Titik di lingkaran (persen) + rotasi menghadap pusat. */
  const ring = (deg: number, r: number) => {
    const rad = (deg * Math.PI) / 180;
    return { left: `${50 + Math.sin(rad) * r}%`, top: `${50 - Math.cos(rad) * r}%`, transform: `translate(-50%,-50%) rotate(${deg}deg)` };
  };
  const slotStyle = (i: number) => ({ ["--a" as string]: `${i * step}deg`, ["--sz" as string]: `${size}%`, ["--ty" as string]: `${(-RADIUS / size) * 100}%` });

  return (
    <div className="pb-stage">
      <div style={{ display: "grid", gap: "1rem", justifyItems: "center", width: "100%" }}>
        <div className="pb-reel-poster">
          <svg viewBox="0 0 100 100" className="pb-reel-burst" aria-hidden="true">
            <polygon points={BURST} fill="currentColor" />
          </svg>
          {top ? <p className="pb-reel-note top">{top}</p> : null}
          {bottom ? <p className="pb-reel-note bottom">{bottom}</p> : null}
          <div className="pb-reel-badge" aria-hidden="true">
            <svg viewBox="0 0 100 100" style={{ width: "100%" }}>
              <polygon points={BURST} fill="currentColor" />
            </svg>
            <span>momen</span>
          </div>

          <div className="pb-wheel">
            <div className="pb-reel-disc" style={{ transform: `rotate(${-turn * step}deg)` }}>
              {Array.from({ length: 8 }, (_, k) => (
                <span key={k} className="pb-reel-notch" style={ring(k * 45 + 22.5, 47)} />
              ))}
              {items.map((it, i) => (
                <button
                  key={i}
                  type="button"
                  className={`pb-reel-slot${i === active ? " on" : ""}`}
                  style={slotStyle(i)}
                  aria-label={`Foto ${i + 1}${it.keterangan ? `: ${it.keterangan}` : ""}`}
                  onClick={() => pick(i)}
                >
                  <Photo src={it.gambar} i={i} />
                </button>
              ))}
              {items.map((_, i) =>
                i % 2 === 0 ? (
                  <span key={`n${i}`} className="pb-reel-num" style={ring(i * step + step / 2, 24)} aria-hidden="true">
                    {i / 2 + 1}
                  </span>
                ) : null,
              )}
            </div>
            <svg viewBox="0 0 10 40" className="pb-reel-arrow" aria-hidden="true">
              <path d="M5 40V6M1 10l4-8 4 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="pb-reel-hub" aria-hidden="true" />
            <div className="pb-reel-center">
              <span className="disc">{label || "DISC 1"}</span>
              <h3>{title || "MEMORIES"}</h3>
              {month ? <span className="month">{month}</span> : null}
            </div>
          </div>
        </div>

        {cur ? (
          <div key={active} className="pb-reel-caption" aria-live="polite">
            <span className="ph">
              <Photo src={cur.gambar} i={active} alt={cur.keterangan} />
            </span>
            <div>
              <p className="pb-kicker" style={{ color: "#8e1b14", textAlign: "left" }}>
                foto {active + 1} / {n}
              </p>
              <strong>{cur.keterangan || "kenangan kecil"}</strong>
            </div>
          </div>
        ) : null}

        <div className="pb-row">
          <button type="button" className="pb-round" aria-label="Putar ke foto sebelumnya" onClick={() => go(-1)}>
            ‹
          </button>
          <button type="button" className="pb-btn ghost" aria-pressed={auto} onClick={() => setAuto((a) => !a)}>
            {auto ? "Berhenti" : "Putar roda ⟳"}
          </button>
          <button type="button" className="pb-round" aria-label="Putar ke foto berikutnya" onClick={() => go(1)}>
            ›
          </button>
          <button type="button" className="pb-btn" onClick={onNext}>
            Lanjut ▸
          </button>
        </div>
      </div>
    </div>
  );
}
