"use client";

import { useState } from "react";
import { Flower } from "./Decor";

const GUSTS = [
  "M-40 180C200 120 420 240 700 160S1200 120 1500 200",
  "M-40 420C260 360 520 470 820 390S1240 360 1500 430",
  "M-40 640C220 590 460 690 760 610S1180 590 1500 650",
];
const PETALS = [
  { t: "18%", s: 22, dur: 9, d: 0.2, c: ["#f2b233", "#c8281e"] },
  { t: "42%", s: 16, dur: 11, d: 1.8, c: ["#f4ead8", "#f2b233"] },
  { t: "66%", s: 26, dur: 10, d: 3.4, c: ["#f6a5b8", "#f2b233"] },
  { t: "30%", s: 14, dur: 12, d: 5.1, c: ["#c8281e", "#f4ead8"] },
];

/** Surat penutup yang terbang ditiup angin lalu bergoyang pelan. */
export function Letter({ text, sign, onReplay }: { text: string; sign: string; onReplay: () => void }) {
  const [gust, setGust] = useState(0);
  return (
    <div className="pb-stage">
      <svg className="pb-wind" key={`w${gust}`} viewBox="0 0 1440 800" preserveAspectRatio="none" aria-hidden="true">
        {GUSTS.map((d, i) => (
          <path key={i} d={d} style={{ ["--d" as string]: `${i * 0.25}s` }} />
        ))}
      </svg>
      {PETALS.map((p, i) => (
        <span key={i} className="pb-petal" style={{ ["--t" as string]: p.t, ["--s" as string]: `${p.s}px`, ["--dur" as string]: `${p.dur}s`, ["--d" as string]: `${p.d}s` }} aria-hidden="true">
          <Flower petal={p.c[0]!} core={p.c[1]!} />
        </span>
      ))}
      <div style={{ display: "grid", gap: "1.6rem", justifyItems: "center", width: "100%" }}>
        <div className="pb-letter-wrap">
          <article key={gust} className="pb-letter blow">
            <p>{text}</p>
            {sign ? <p className="sign">— {sign}</p> : null}
          </article>
        </div>
        <div className="pb-row">
          <button type="button" className="pb-btn" onClick={() => setGust((g) => g + 1)}>
            Tiup lagi 🌬
          </button>
          <button type="button" className="pb-btn ghost" onClick={onReplay}>
            Ulangi dari awal
          </button>
        </div>
      </div>
    </div>
  );
}
