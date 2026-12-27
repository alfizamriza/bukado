"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

export type SignaturePadHandle = {
  clear: () => void;
  /** PNG transparan, dipangkas ke area coretan (+ margin). null bila kosong. */
  toBlob: () => Promise<Blob | null>;
  hasInk: () => boolean;
};

type Point = { x: number; y: number };

/**
 * Pad tanda tangan (jari/mouse/pena). Garis dihaluskan dengan kurva kuadratik,
 * ketebalan mengikuti kecepatan goresan. Dipakai editor (tanda tangan pengirim)
 * dan template Janji Tahun Baru (tanda tangan penerima).
 */
export function SignaturePad({
  ref,
  ink = "#111111",
  className,
  label = "Area tanda tangan",
  onInkChange,
}: {
  ref?: Ref<SignaturePadHandle>;
  ink?: string;
  className?: string;
  label?: string;
  onInkChange?: (hasInk: boolean) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({ drawing: false, last: null as Point | null, mid: null as Point | null, width: 2.6, ink: false, bounds: null as null | { x0: number; y0: number; x1: number; y1: number } });
  const inkRef = useRef(ink);
  const onInkRef = useRef(onInkChange);
  useEffect(() => {
    inkRef.current = ink;
    onInkRef.current = onInkChange;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const fit = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width === w && canvas.height === h) return;
      // Ukuran berubah → simpan coretan lama lalu gambar ulang dengan skala baru.
      const prev = state.current.ink ? ctx.getImageData(0, 0, canvas.width, canvas.height) : null;
      const pw = canvas.width;
      const ph = canvas.height;
      canvas.width = w;
      canvas.height = h;
      if (prev) {
        const tmp = document.createElement("canvas");
        tmp.width = pw;
        tmp.height = ph;
        tmp.getContext("2d")?.putImageData(prev, 0, 0);
        ctx.drawImage(tmp, 0, 0, w, h);
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);

    const pos = (e: PointerEvent): Point => {
      const rect = canvas.getBoundingClientRect();
      return { x: ((e.clientX - rect.left) / rect.width) * canvas.width, y: ((e.clientY - rect.top) / rect.height) * canvas.height };
    };
    const grow = (p: Point, r: number) => {
      const b = state.current.bounds;
      state.current.bounds = b
        ? { x0: Math.min(b.x0, p.x - r), y0: Math.min(b.y0, p.y - r), x1: Math.max(b.x1, p.x + r), y1: Math.max(b.y1, p.y + r) }
        : { x0: p.x - r, y0: p.y - r, x1: p.x + r, y1: p.y + r };
    };
    const scale = () => canvas.width / Math.max(1, canvas.getBoundingClientRect().width);

    const down = (e: PointerEvent) => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      const p = pos(e);
      const s = state.current;
      s.drawing = true;
      s.last = p;
      s.mid = p;
      s.width = 2.6 * scale();
      ctx.fillStyle = inkRef.current;
      ctx.beginPath();
      ctx.arc(p.x, p.y, s.width / 2, 0, Math.PI * 2);
      ctx.fill();
      grow(p, s.width);
      if (!s.ink) {
        s.ink = true;
        onInkRef.current?.(true);
      }
    };
    const move = (e: PointerEvent) => {
      const s = state.current;
      if (!s.drawing || !s.last || !s.mid) return;
      e.preventDefault();
      const p = pos(e);
      const dist = Math.hypot(p.x - s.last.x, p.y - s.last.y);
      // Goresan cepat → lebih tipis, seperti tinta pena.
      const target = Math.max(1.4, Math.min(3.4, 4.2 - dist / (6 * scale()))) * scale();
      s.width = s.width * 0.7 + target * 0.3;
      const mid = { x: (s.last.x + p.x) / 2, y: (s.last.y + p.y) / 2 };
      ctx.strokeStyle = inkRef.current;
      ctx.lineWidth = s.width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(s.mid.x, s.mid.y);
      ctx.quadraticCurveTo(s.last.x, s.last.y, mid.x, mid.y);
      ctx.stroke();
      grow(p, s.width);
      s.last = p;
      s.mid = mid;
    };
    const up = () => {
      state.current.drawing = false;
      state.current.last = null;
    };

    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    return () => {
      ro.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      clear() {
        const canvas = canvasRef.current;
        canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
        const had = state.current.ink;
        state.current.ink = false;
        state.current.bounds = null;
        if (had) onInkRef.current?.(false);
      },
      hasInk: () => state.current.ink,
      toBlob() {
        const canvas = canvasRef.current;
        const b = state.current.bounds;
        if (!canvas || !state.current.ink || !b) return Promise.resolve(null);
        const pad = 12 * (canvas.width / Math.max(1, canvas.getBoundingClientRect().width));
        const x0 = Math.max(0, Math.floor(b.x0 - pad));
        const y0 = Math.max(0, Math.floor(b.y0 - pad));
        const x1 = Math.min(canvas.width, Math.ceil(b.x1 + pad));
        const y1 = Math.min(canvas.height, Math.ceil(b.y1 + pad));
        const out = document.createElement("canvas");
        // Batasi sisi terpanjang 1200 px (sama dengan batas server).
        const k = Math.min(1, 1200 / Math.max(x1 - x0, y1 - y0));
        out.width = Math.max(1, Math.round((x1 - x0) * k));
        out.height = Math.max(1, Math.round((y1 - y0) * k));
        out.getContext("2d")?.drawImage(canvas, x0, y0, x1 - x0, y1 - y0, 0, 0, out.width, out.height);
        return new Promise((resolve) => out.toBlob((blob) => resolve(blob), "image/png"));
      },
    }),
    [],
  );

  return <canvas ref={canvasRef} className={className} role="img" aria-label={label} style={{ touchAction: "none", width: "100%", height: "100%", display: "block" }} />;
}
