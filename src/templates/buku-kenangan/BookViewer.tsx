"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { drawFace, PAGE_H, PAGE_W, resolveFonts, type Face, type Ink } from "./pageArt";

// Three.js hanya dimuat di browser & hanya saat buku 3D benar-benar tampil.
const Book3D = dynamic(() => import("./Book3D"), {
  ssr: false,
  loading: () => <div className="bk-book-loading">Menyiapkan buku…</div>,
});

export type BookPage = { gambar?: string; keterangan?: string; tanggal?: string };

type Props = {
  title: string;
  sub: string;
  to: string;
  from: string;
  opening: string;
  closing: string;
  pages: BookPage[];
  ink: Ink;
  /** CSS variable font tulisan tangan & isi, mis. "--tf-caveat". */
  fontVars: { hand: string; body: string };
};

let webgl: boolean | undefined;
function supportsWebGL() {
  if (webgl === undefined) {
    try {
      const c = document.createElement("canvas");
      webgl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webgl = false;
    }
  }
  return webgl;
}

/** Mode awal: 3D bila WebGL ada & pengguna tidak memilih gerak dikurangi. */
const autoMode = () => (supportsWebGL() && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "3d" : "flat");
const noSubscribe = () => () => undefined;

/** Susunan sisi halaman (selalu genap: tiap lembar punya depan & belakang). */
function buildFaces(p: Props): Face[] {
  const faces: Face[] = [{ kind: "cover", title: p.title, sub: p.sub, to: p.to }];
  faces.push({ kind: "note", heading: "Halo, kamu", text: p.opening || "Buku kecil ini berisi potongan hari-hari kita.", sign: p.from });
  p.pages.forEach((pg, idx) => faces.push({ kind: "photo", src: pg.gambar ?? "", caption: pg.keterangan ?? "", date: pg.tanggal ?? "", idx }));
  faces.push({ kind: "note", heading: "Untuk nanti", text: p.closing || "Halaman berikutnya kita isi bersama.", sign: p.from });
  if (faces.length % 2 === 0) faces.push({ kind: "blank" });
  faces.push({ kind: "back", from: p.from });
  return faces;
}

/**
 * Penampil buku kenangan: buku 3D yang bisa diseret/diketuk untuk membalik
 * halaman, dengan mode datar (2D) sebagai cadangan untuk perangkat tanpa
 * WebGL atau pengguna yang memilih gerak dikurangi.
 */
export function BookViewer(props: Props) {
  const root = useRef<HTMLDivElement>(null);
  const faces = useMemo(() => buildFaces(props), [props]);
  const leaves = faces.length / 2;
  const [canvases, setCanvases] = useState<HTMLCanvasElement[] | null>(null);
  const [urls, setUrls] = useState<string[]>([]);
  const detected = useSyncExternalStore(noSubscribe, autoMode, () => null);
  const [choice, setMode] = useState<"3d" | "flat" | null>(null);
  const mode = choice ?? detected;
  const [rawPage, setPage] = useState(0);
  const page = Math.min(rawPage, leaves);
  const [drag, setDrag] = useState<{ leaf: number; p: number } | null>(null);
  const start = useRef<{ x: number; id: number; moved: boolean } | null>(null);

  // Gambar ulang halaman saat isi berubah (editor mengetik → jeda 250 ms).
  const key = JSON.stringify([faces, props.ink, props.fontVars]);
  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      await document.fonts?.ready;
      const el = root.current;
      if (!el || !alive) return;
      const fonts = resolveFonts(el, props.fontVars.hand, props.fontVars.body);
      const out = await Promise.all(faces.map((f, i) => drawFace(f, props.ink, fonts, i * 31, i % 2 === 1)));
      if (!alive) return;
      setCanvases(out);
      setUrls(out.map((c) => c.toDataURL("image/jpeg", 0.86)));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` mewakili semua input gambar
  }, [key]);

  const go = useCallback((d: number) => setPage((p) => Math.max(0, Math.min(leaves, p + d))), [leaves]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (!el.contains(document.activeElement) && document.activeElement !== document.body) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [go]);

  // Seret untuk membalik (ikut jari), ketuk kanan/kiri untuk maju/mundur.
  const onDown = (e: React.PointerEvent) => {
    start.current = { x: e.clientX, id: e.pointerId, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    if (!s.moved && Math.abs(dx) < 8) return;
    s.moved = true;
    const span = e.currentTarget.clientWidth * 0.45;
    if (dx < 0 && page < leaves) setDrag({ leaf: page, p: Math.min(1, -dx / span) });
    else if (dx > 0 && page > 0) setDrag({ leaf: page - 1, p: 1 - Math.min(1, dx / span) });
  };
  const onUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    if (s.moved) {
      if (drag) {
        if (drag.leaf === page && drag.p > 0.3) go(1);
        else if (drag.leaf === page - 1 && drag.p < 0.7) go(-1);
      }
      setDrag(null);
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    go(e.clientX - r.left > r.width / 2 ? 1 : -1);
  };

  const label = page === 0 ? "Sampul" : page >= leaves ? "Belakang" : `Halaman ${page * 2 - 1}–${page * 2}`;

  return (
    <div ref={root} className="bk-book">
      <div className="bk-book-bar">
        <span className="bk-book-hint">{mode === "3d" ? "seret atau ketuk untuk membalik" : "ketuk untuk membalik"}</span>
        <div className="bk-seg" role="group" aria-label="Tampilan buku">
          <button type="button" className={mode === "flat" ? "on" : undefined} onClick={() => setMode("flat")} aria-pressed={mode === "flat"}>
            Datar
          </button>
          <button
            type="button"
            className={mode === "3d" ? "on" : undefined}
            onClick={() => supportsWebGL() && setMode("3d")}
            aria-pressed={mode === "3d"}
          >
            3D
          </button>
        </div>
      </div>

      <div
        className="bk-stage"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => {
          start.current = null;
          setDrag(null);
        }}
        role="region"
        aria-roledescription="buku"
        aria-label={`Buku kenangan, ${label}`}
      >
        {!canvases || !mode ? (
          <div className="bk-book-loading">Menyiapkan buku…</div>
        ) : mode === "3d" ? (
          <Book3D faces={canvases} page={page} drag={drag} coverColor={props.ink.cover} />
        ) : (
          <FlatBook urls={urls} page={page} leaves={leaves} />
        )}
      </div>

      <div className="bk-book-nav">
        <button type="button" className="bk-round" onClick={() => go(-1)} disabled={page === 0} aria-label="Halaman sebelumnya">
          ‹
        </button>
        <span aria-live="polite">{label}</span>
        <button type="button" className="bk-round" onClick={() => go(1)} disabled={page >= leaves} aria-label="Halaman berikutnya">
          ›
        </button>
      </div>
    </div>
  );
}

/** Mode datar: dua halaman berdampingan (satu halaman di layar sempit). */
function FlatBook({ urls, page, leaves }: { urls: string[]; page: number; leaves: number }) {
  const left = page > 0 ? urls[page * 2 - 1] : undefined;
  const right = page < leaves ? urls[page * 2] : undefined;
  return (
    <div className="bk-flat" style={{ aspectRatio: `${(PAGE_W * 2) / PAGE_H}` }}>
      <div key={`l${page}`} className="bk-flat-page left">
        {/* eslint-disable-next-line @next/next/no-img-element -- gambar data URL hasil canvas */}
        {left ? <img src={left} alt="" draggable={false} /> : null}
      </div>
      <div key={`r${page}`} className="bk-flat-page right">
        {/* eslint-disable-next-line @next/next/no-img-element -- gambar data URL hasil canvas */}
        {right ? <img src={right} alt="" draggable={false} /> : null}
      </div>
    </div>
  );
}
