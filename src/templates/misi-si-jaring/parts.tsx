"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { asset, type Memory } from "./content";

export type Pose = "ayun-bunga" | "ayun-dadah" | "mikir" | "ketawa" | "kaget" | "tunjuk" | "undang";

/** Si Jaring. `h` = tinggi gambar (CSS), `style` = letak. */
export function Hero({ pose, h, motion, style }: { pose: Pose; h: string; motion: "hang" | "stand" | "shake" | "laugh"; style: CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element -- stiker kecil dari /public, ukurannya mengikuti layar
  return <img className={`mj-hero ${motion}`} src={asset(pose)} alt="" draggable={false} style={{ ...style, "--h": h } as CSSProperties} />;
}

/** Panel dialog. Mengambil fokus saat muncul supaya pembaca layar ikut berpindah. */
export function Panel({ title, children }: { title: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <div ref={ref} className="mj-panel" role="group" aria-label={title} tabIndex={-1}>
      <h2>{title}</h2>
      {children}
    </div>
  );
}

/** Jam lima juring: yang sudah terkumpul berwarna. */
export function Clock({ got, total }: { got: number; total: number }) {
  const p = (a: number, r: number) => `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
  return (
    <svg viewBox="-20 -20 40 40" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => {
        const a = (i / total) * Math.PI * 2 - Math.PI / 2 + 0.06;
        const b = ((i + 1) / total) * Math.PI * 2 - Math.PI / 2 - 0.06;
        return <path key={i} d={`M${p(a, 5)}L${p(a, 18)}A18 18 0 0 1 ${p(b, 18)}L${p(b, 5)}A5 5 0 0 0 ${p(a, 5)}Z`} fill={i < got ? "var(--t-accent)" : "none"} stroke="#100d0e" strokeWidth="2" />;
      })}
    </svg>
  );
}

export function Detail({ memory, onClose }: { memory: Memory; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    if (d && !d.open) d.showModal();
    return () => {
      root.style.overflow = before;
      d?.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="mj-dialog"
      aria-label={memory.title || "Kenangan"}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mj-detail">
        {/* eslint-disable-next-line @next/next/no-img-element -- foto pengguna dari Storage */}
        <img src={memory.src} alt={memory.title || "Foto kenangan"} />
        <div>
          {memory.title ? <h2>{memory.title}</h2> : null}
          {memory.story ? <p>{memory.story}</p> : null}
          <div className="mj-row">
            <button type="button" className="mj-btn" onClick={onClose}>
              Kembali ke lorong
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
