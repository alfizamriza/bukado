"use client";

import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { STRIP_H, STRIP_W } from "./compose";

export type SketchHandle = { canvas: () => HTMLCanvasElement | null; clear: () => void };

const COLORS = ["#f2b233", "#f4ead8", "#c8281e", "#1a1414"];

/** Kanvas coretan transparan seukuran strip (1200×3600), digambar di atas pratinjau strip. */
export const SketchLayer = forwardRef<SketchHandle, { background: string }>(function SketchLayer({ background }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [color, setColor] = useState(COLORS[0]!);
  const [size, setSize] = useState(14);
  const history = useRef<ImageData[]>([]);

  useImperativeHandle(ref, () => ({
    canvas: () => canvas.current,
    clear: () => canvas.current?.getContext("2d")?.clearRect(0, 0, STRIP_W, STRIP_H),
  }));

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * STRIP_W, y: ((e.clientY - r.top) / r.height) * STRIP_H };
  };
  const ctx = () => canvas.current?.getContext("2d") ?? null;

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = ctx();
    if (!c) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    history.current.push(c.getImageData(0, 0, STRIP_W, STRIP_H));
    if (history.current.length > 15) history.current.shift();
    last.current = point(e);
    move(e);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = ctx();
    if (!c || !last.current) return;
    const p = point(e);
    c.strokeStyle = color;
    c.lineWidth = size;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(last.current.x, last.current.y);
    c.lineTo(p.x + 0.01, p.y);
    c.stroke();
    last.current = p;
  };
  const up = () => {
    last.current = null;
  };
  const undo = () => {
    const prev = history.current.pop();
    if (prev) ctx()?.putImageData(prev, 0, 0);
  };

  return (
    <div className="pb-sketch">
      <div className="pb-sketch-tools" role="toolbar" aria-label="Alat coret">
        {COLORS.map((c) => (
          <button key={c} type="button" className={`swatch${c === color ? " on" : ""}`} style={{ background: c }} aria-label={`Warna ${c}`} aria-pressed={c === color} onClick={() => setColor(c)} />
        ))}
        <button type="button" className="tool" aria-pressed={size === 14} onClick={() => setSize(14)}>
          Tipis
        </button>
        <button type="button" className="tool" aria-pressed={size === 34} onClick={() => setSize(34)}>
          Tebal
        </button>
        <button type="button" className="tool" onClick={undo}>
          ↶ Urungkan
        </button>
        <button type="button" className="tool" onClick={() => ctx()?.clearRect(0, 0, STRIP_W, STRIP_H)}>
          Hapus
        </button>
      </div>
      <div className="pb-sketch-stage">
        {/* eslint-disable-next-line @next/next/no-img-element -- data URL hasil kanvas lokal */}
        <img src={background} alt="Pratinjau strip" draggable={false} />
        <canvas ref={canvas} width={STRIP_W} height={STRIP_H} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="Area coret di atas strip" />
      </div>
    </div>
  );
});
