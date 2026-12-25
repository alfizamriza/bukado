"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Starfield } from "./Starfield";

type Pt = { x: number; y: number };

/** Posisi bintang (persen) mengikuti gelombang; potret = ular vertikal, lanskap = horizontal. */
function layout(n: number, portrait: boolean): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    return portrait
      ? { x: 50 + Math.sin(i * 1.25) * 30, y: 22 + t * 46 }
      : { x: 10 + t * 80, y: 50 + Math.sin(i * 1.05 + 0.4) * 13 };
  });
}

/**
 * Game rasi bintang: tiap kata = satu bintang; penerima menyambungkan sesuai
 * urutan. Salah urutan → bintang bergetar & bintang berikutnya diberi petunjuk.
 */
export function Constellation({ title, words, onDone, from }: { title: string; words: string[]; onDone: () => void; from?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [portrait, setPortrait] = useState(false);
  const [next, setNext] = useState(0);
  const [shake, setShake] = useState<number | null>(null);
  const [hint, setHint] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const done = next >= words.length;
  const pts = useMemo(() => layout(words.length, portrait), [words.length, portrait]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const r = e!.contentRect;
      setPortrait(r.width < 640 || r.height > r.width * 1.1);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Petunjuk muncul bila penerima diam 4 detik.
  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => setHint(true), 4000);
    return () => clearTimeout(t);
  }, [next, done]);

  const tap = (i: number) => {
    if (done) return;
    if (i === next) {
      setNext((n) => n + 1);
      setHint(false);
      if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(12);
    } else if (i > next) {
      setShake(i);
      setHint(true);
      setTimeout(() => setShake(null), 420);
    }
  };

  return (
    <div
      ref={box}
      className="bk-rasi"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setTilt({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 });
      }}
    >
      <Starfield />
      <Planets tilt={tilt} />
      <header className="bk-rasi-head">
        <p className="bk-kicker">peta kecil dari kita</p>
        <h1>{title || "Rasi Cinta"}</h1>
        <p className="bk-rasi-sub">{done ? "Kamu menemukannya ✦" : "Sambungkan bintang sesuai urutan kalimat"}</p>
        <div className="bk-dots" aria-hidden="true">
          {words.map((_, i) => (
            <i key={i} className={i < next ? "on" : undefined} />
          ))}
        </div>
      </header>

      <svg className="bk-rasi-lines" aria-hidden="true">
        {pts.slice(1, Math.max(1, next)).map((p, i) => {
          const a = pts[i]!;
          return <line key={i} x1={`${a.x}%`} y1={`${a.y}%`} x2={`${p.x}%`} y2={`${p.y}%`} className="bk-line" pathLength={1} />;
        })}
      </svg>

      {pts.map((p, i) => {
        const lit = i < next;
        const isNext = i === next && !done;
        return (
          <button
            key={i}
            type="button"
            className={`bk-star${lit ? " lit" : ""}${isNext && hint ? " hint" : ""}${shake === i ? " shake" : ""}${done ? " done" : ""}`}
            style={{ left: `${p.x}%`, top: `${p.y}%`, animationDelay: `${i * 0.08}s` }}
            onClick={() => tap(i)}
            aria-label={lit ? `Bintang ${i + 1}: ${words[i]}` : `Bintang ${i + 1}`}
          >
            <span className="bk-star-core" />
            <span className={`bk-word${i % 2 ? " up" : ""}`}>{words[i]}</span>
          </button>
        );
      })}

      <footer className="bk-rasi-foot">
        <p className={`bk-phrase${done ? " done" : ""}`} aria-live="polite">
          {next === 0 ? <span className="bk-muted">ketuk bintang pertama…</span> : words.slice(0, next).join(" ")}
        </p>
        <div className="bk-rasi-actions">
          {next > 0 && !done ? (
            <button type="button" className="bk-btn ghost" onClick={() => setNext(0)}>
              Hapus jalur
            </button>
          ) : null}
          {done ? (
            <button type="button" className="bk-btn primary" onClick={onDone}>
              Lanjut ✦
            </button>
          ) : (
            <button type="button" className="bk-link" onClick={onDone}>
              lewati
            </button>
          )}
        </div>
        {done && from ? <p className="bk-from">— {from}</p> : null}
      </footer>
      {done ? <ShootingStars /> : null}
    </div>
  );
}

/** Planet & bulan ilustrasi sendiri, bergeser halus mengikuti pointer. */
function Planets({ tilt }: { tilt: { x: number; y: number } }) {
  const move = (d: number) => ({ transform: `translate(${tilt.x * d}px, ${tilt.y * d}px)` });
  return (
    <div className="bk-planets" aria-hidden="true">
      <svg className="bk-planet p1" viewBox="0 0 200 120" style={move(-22)}>
        <defs>
          <radialGradient id="bk-pg1" cx="35%" cy="35%">
            <stop offset="0" stopColor="#ffd59a" />
            <stop offset="1" stopColor="#e2683c" />
          </radialGradient>
        </defs>
        <ellipse cx="100" cy="62" rx="92" ry="20" fill="none" stroke="#f6c56b" strokeWidth="5" opacity=".7" />
        <circle cx="100" cy="60" r="38" fill="url(#bk-pg1)" />
        <path d="M66 52q34-8 68 2M64 66q36 8 72-2" stroke="#c4502b" strokeWidth="4" fill="none" opacity=".5" />
        <path d="M10 62a90 20 0 0 0 180 0" stroke="#f6c56b" strokeWidth="5" fill="none" />
      </svg>
      <svg className="bk-planet p2" viewBox="0 0 120 120" style={move(16)}>
        <defs>
          <radialGradient id="bk-pg2" cx="40%" cy="35%">
            <stop offset="0" stopColor="#c9b6ff" />
            <stop offset="1" stopColor="#5b3fb8" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="40" fill="url(#bk-pg2)" />
        <circle cx="46" cy="48" r="7" fill="#4a2f9c" opacity=".5" />
        <circle cx="72" cy="70" r="10" fill="#4a2f9c" opacity=".4" />
      </svg>
      <svg className="bk-planet p3" viewBox="0 0 120 120" style={move(-12)}>
        <path d="M78 18a44 44 0 1 0 24 76A38 38 0 1 1 78 18z" fill="#fff4cf" />
      </svg>
      <svg className="bk-planet p4" viewBox="0 0 120 120" style={move(26)}>
        <defs>
          <radialGradient id="bk-pg4" cx="40%" cy="35%">
            <stop offset="0" stopColor="#9ff3dd" />
            <stop offset="1" stopColor="#1f8f86" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="26" fill="url(#bk-pg4)" />
        <ellipse cx="60" cy="62" rx="44" ry="9" fill="none" stroke="#ff9ec1" strokeWidth="3" transform="rotate(-18 60 60)" />
      </svg>
    </div>
  );
}

function ShootingStars() {
  return (
    <div className="bk-shoot" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <i key={i} style={{ top: `${8 + i * 14}%`, left: `${55 + i * 9}%`, animationDelay: `${i * 0.5}s` }} />
      ))}
    </div>
  );
}
