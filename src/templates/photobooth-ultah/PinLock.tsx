"use client";

import { useState } from "react";
import { Scribble } from "./Scribble";

/**
 * Layar kunci PIN ala-ala. Hiasan, bukan pengaman: PIN ikut terkirim ke
 * browser bersama data kado. Ketukan pertama juga memulai musik (gesture).
 */
export function PinLock({ pin, hint, to, demo, onUnlock }: { pin: string; hint: string; to: string; demo?: boolean; onUnlock: () => void }) {
  const [entry, setEntry] = useState("");
  const [shake, setShake] = useState(false);
  const len = Math.min(Math.max(pin.length, 4), 6);

  const press = (digit: string) => {
    if (entry.length >= len) return;
    const next = entry + digit;
    setEntry(next);
    if (next.length < len) return;
    if (next === pin) {
      window.setTimeout(onUnlock, 250);
    } else {
      setShake(true);
      window.setTimeout(() => {
        setShake(false);
        setEntry("");
      }, 480);
    }
  };

  return (
    <div className="pb-stage">
      <div className={`pb-pin${shake ? " shake" : ""}`}>
        <Scribble kind="star" style={{ width: 70, top: -30, right: -10 }} />
        <p className="pb-kicker">kado untuk {to}</p>
        <h1 className="pb-title">
          masukkan <em>PIN</em>
        </h1>
        {hint ? <p className="pb-hint">petunjuk: {hint}</p> : null}
        {demo ? <p className="pb-demo-pin">Demo: PIN-nya {pin}</p> : null}
        <div className="pb-pin-dots" aria-label={`${entry.length} dari ${len} angka`} role="status">
          {Array.from({ length: len }, (_, i) => (
            <span key={i} className={i < entry.length ? "on" : ""} />
          ))}
        </div>
        <div className="pb-keys">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <button key={d} type="button" onClick={() => press(d)}>
              {d}
            </button>
          ))}
          <button type="button" className="alt" onClick={() => setEntry("")} aria-label="Hapus semua">
            ✕
          </button>
          <button type="button" onClick={() => press("0")}>
            0
          </button>
          <button type="button" className="alt" onClick={() => setEntry((e) => e.slice(0, -1))} aria-label="Hapus satu angka">
            ⌫
          </button>
        </div>
      </div>
    </div>
  );
}
