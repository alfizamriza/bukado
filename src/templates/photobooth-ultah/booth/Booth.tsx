"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RenderMode } from "../../types";
import { cropToFrame, startCamera, type CameraSession } from "./camera";
import { composeStrip, stripLayout, stripToBlob } from "./compose";
import { applyFilter, FILTERS, type FilterId } from "./filters";
import { playShutter } from "./shutter";
import { SketchLayer, type SketchHandle } from "./SketchLayer";

type Step = "intro" | "shoot" | "sketch" | "done";
type SendState = "idle" | "sending" | "sent" | "error";

/** Pratinjau CSS kira-kira untuk video langsung; hasil akhir memakai applyFilter (piksel). */
const LIVE_CSS: Record<FilterId, string> = {
  maroon: "grayscale(1) sepia(1) hue-rotate(-28deg) saturate(2.4) contrast(1.15) brightness(.95)",
  halftone: "grayscale(1) contrast(1.7)",
  sepia: "sepia(.9) contrast(1.05)",
  asli: "none",
};

const SHOTS = 2;
const FRAME = stripLayout().frames[0]!;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // tanpa ini kanvas "tercemar" dan strip tidak bisa disimpan
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function filtered(src: HTMLCanvasElement, id: FilterId): HTMLCanvasElement {
  if (id === "asli") return src;
  const ctx = src.getContext("2d")!;
  const out = applyFilter(ctx.getImageData(0, 0, src.width, src.height), id);
  ctx.putImageData(new ImageData(out.data, out.width, out.height), 0, 0);
  return src;
}

/** Nama font sebenarnya di balik variabel next/font (kanvas tidak mengerti var()). */
function resolveFont(el: HTMLElement | null, cssVar: string, fallback: string) {
  const v = el ? getComputedStyle(el).getPropertyValue(cssVar).trim() : "";
  return v ? `${v}, ${fallback}` : fallback;
}

/**
 * Photobooth penerima: 2 foto pengirim sudah ada, penerima mengambil 2 foto
 * (kamera depan, atau pilih file bila kamera tidak tersedia), memberi coretan,
 * lalu strip gabungan diunduh dan (mode live) dikirim ke pemilik kado.
 */
export function Booth({
  senderPhotos,
  title,
  date,
  to,
  from,
  fontVars,
  mode,
  giftSlug,
  onNext,
}: {
  senderPhotos: string[];
  title: string;
  date: string;
  to: string;
  from: string;
  fontVars: { hand: string; body: string };
  mode: RenderMode;
  giftSlug?: string;
  onNext: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const session = useRef<CameraSession | null>(null);
  const sketch = useRef<SketchHandle>(null);
  const sentOnce = useRef(false);

  const [step, setStep] = useState<Step>("intro");
  const [camMode, setCamMode] = useState<"camera" | "file" | null>(null);
  const [filter, setFilter] = useState<FilterId>("maroon");
  const [shots, setShots] = useState<HTMLCanvasElement[]>([]);
  const [count, setCount] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState<{ url: string; blob: Blob } | null>(null);
  const [send, setSend] = useState<SendState>("idle");
  const [error, setError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (session.current?.mode === "camera") session.current.stop();
    session.current = null;
  }, []);
  useEffect(() => stopCamera, [stopCamera]);
  useEffect(() => () => void (result && URL.revokeObjectURL(result.url)), [result]);

  const fonts = useCallback(async () => {
    const hand = resolveFont(root.current, fontVars.hand, "cursive");
    const body = resolveFont(root.current, fontVars.body, "sans-serif");
    try {
      await Promise.all([document.fonts.load(`bold 120px ${hand}`), document.fonts.load(`600 54px ${body}`)]);
    } catch {
      /* pakai fallback */
    }
    return { hand, body };
  }, [fontVars.hand, fontVars.body]);

  const build = useCallback(
    async (receiver: HTMLCanvasElement[], withSketch: boolean) => {
      const sender = await Promise.all(senderPhotos.map(loadImage));
      return composeStrip({ sender, receiver, title, date, fonts: await fonts(), sketch: withSketch ? sketch.current?.canvas() : null });
    },
    [senderPhotos, title, date, fonts],
  );

  const begin = async () => {
    setError(null);
    setShots([]);
    setStep("shoot");
    // Tunggu <video> terpasang.
    await new Promise((r) => requestAnimationFrame(r));
    if (!video.current) return;
    const s = await startCamera(video.current);
    session.current = s;
    setCamMode(s.mode);
  };

  const afterShot = async (shot: HTMLCanvasElement) => {
    playShutter();
    setFlash(true);
    window.setTimeout(() => setFlash(false), 180);
    const next = [...shots, shot];
    setShots(next);
    if (next.length < SHOTS) return;
    stopCamera();
    try {
      const strip = await build(next, false);
      setPreview(strip.toDataURL("image/jpeg", 0.8));
      setStep("sketch");
    } catch {
      setError("Strip gagal disusun. Coba lagi.");
    }
  };

  const shoot = () => {
    const v = video.current;
    if (!v || count !== null) return;
    let n = 3;
    setCount(n);
    const t = window.setInterval(() => {
      n -= 1;
      if (n > 0) {
        setCount(n);
        return;
      }
      window.clearInterval(t);
      setCount(null);
      void afterShot(filtered(cropToFrame(v, FRAME.w, FRAME.h, true), filter));
    }, 800);
  };

  const pickFile = async (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    const img = await loadImage(url);
    URL.revokeObjectURL(url);
    if (!img) {
      setError("Foto tidak bisa dibaca. Coba foto lain.");
      return;
    }
    setError(null);
    await afterShot(filtered(cropToFrame(img, FRAME.w, FRAME.h), filter));
  };

  const canSend = mode === "live" && !!giftSlug;
  const upload = useCallback(
    async (blob: Blob) => {
      // Kirim sekali saja per strip (cegah ketukan ganda / kirim dobel).
      if (!giftSlug || sentOnce.current) return;
      sentOnce.current = true;
      setSend("sending");
      setError(null);
      try {
        const form = new FormData();
        form.append("strip", blob, "strip.jpg");
        const res = await fetch(`/api/booth/${encodeURIComponent(giftSlug)}`, { method: "POST", body: form });
        if (res.ok) {
          setSend("sent");
          return;
        }
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Strip gagal dikirim.");
        // 429 kuota penuh tidak akan berhasil bila diulang; error lain boleh dicoba lagi.
        if (res.status !== 429) sentOnce.current = false;
        setSend("error");
      } catch {
        sentOnce.current = false;
        setError("Koneksi bermasalah. Strip belum terkirim.");
        setSend("error");
      }
    },
    [giftSlug],
  );

  const finish = async () => {
    try {
      const strip = await build(shots, true);
      const blob = await stripToBlob(strip);
      setResult({ url: URL.createObjectURL(blob), blob });
      setStep("done");
    } catch {
      setError("Strip gagal disimpan. Coba lagi.");
    }
  };

  const retake = () => {
    setResult(null);
    setPreview("");
    setSend("idle");
    sentOnce.current = false;
    void begin();
  };

  return (
    <div className="pb-stage" ref={root}>
      <div className="pb-booth">
        <h2 className="pb-title">
          photo<em>booth</em>
        </h2>

        {step === "intro" ? (
          <>
            <p className="pb-hint">Aku sudah berfoto duluan. Sekarang giliranmu, {to}!</p>
            <div className="pb-senders">
              {senderPhotos.map((src, i) => (
                <span key={i} className="pb-halftone pb-frame">
                  {src ? (
                    // eslint-disable-next-line @next/next/no-img-element -- foto Storage milik pengirim
                    <img src={src} alt={`Foto pengirim ${i + 1}`} />
                  ) : (
                    <span className="pb-frame-empty">foto {i + 1}</span>
                  )}
                </span>
              ))}
            </div>
            <button type="button" className="pb-btn" onClick={begin}>
              Mulai foto 📸
            </button>
          </>
        ) : null}

        {step === "shoot" ? (
          <>
            <p className="pb-kicker">
              foto {Math.min(shots.length + 1, SHOTS)} dari {SHOTS}
            </p>
            <div className="pb-viewfinder">
              <video ref={video} playsInline muted style={{ filter: LIVE_CSS[filter], display: camMode === "camera" ? "block" : "none" }} />
              {camMode === "file" ? (
                <div className="pb-nocam">
                  <p>Kamera tidak tersedia atau izinnya ditolak. Ambil/pilih foto dari galeri saja.</p>
                </div>
              ) : null}
              {camMode === null ? <div className="pb-nocam">Menyalakan kamera…</div> : null}
              {count !== null ? <span className="pb-count">{count}</span> : null}
              {flash ? <span className="pb-flash" /> : null}
            </div>
            <div className="pb-filters" role="radiogroup" aria-label="Filter">
              {FILTERS.map((f) => (
                <button key={f.id} type="button" role="radio" aria-checked={filter === f.id} className={filter === f.id ? "on" : ""} onClick={() => setFilter(f.id)}>
                  {f.label}
                </button>
              ))}
            </div>
            <div className="pb-row">
              {camMode === "camera" ? (
                <button type="button" className="pb-shutter" onClick={shoot} disabled={count !== null} aria-label="Ambil foto">
                  <span />
                </button>
              ) : null}
              {camMode === "file" ? (
                <>
                  <input ref={fileInput} type="file" accept="image/*" capture="user" hidden onChange={(e) => void pickFile(e.target.files?.[0]).finally(() => (e.target.value = ""))} />
                  <button type="button" className="pb-btn" onClick={() => fileInput.current?.click()}>
                    Pilih foto {shots.length + 1}
                  </button>
                </>
              ) : null}
            </div>
          </>
        ) : null}

        {step === "sketch" && preview ? (
          <>
            <p className="pb-hint">Coret-coret dulu biar makin lucu ✏️</p>
            <SketchLayer ref={sketch} background={preview} />
            <div className="pb-row">
              <button type="button" className="pb-btn ghost" onClick={retake}>
                Foto ulang
              </button>
              <button type="button" className="pb-btn" onClick={finish}>
                Selesai ✓
              </button>
            </div>
          </>
        ) : null}

        {step === "done" && result ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- blob lokal hasil kanvas */}
            <img src={result.url} alt="Strip photobooth kita" className="pb-strip-final" />
            <p className="pb-hint" role="status">
              {!canSend
                ? `Di kado asli, strip ini terkirim ke ${from || "pengirim"}.`
                : send === "sending"
                  ? "Mengirim…"
                  : send === "sent"
                    ? `Terkirim! ${from || "Pengirim"} bisa melihatnya.`
                    : ""}
            </p>
            <div className="pb-row">
              <a className="pb-btn" href={result.url} download="strip-photobooth.jpg">
                Unduh strip ⬇
              </a>
              {canSend && send !== "sent" ? (
                <button type="button" className="pb-btn" disabled={send === "sending"} onClick={() => void upload(result.blob)}>
                  {send === "error" ? "Kirim ulang" : `Kirim ke ${from || "pengirim"} 💌`}
                </button>
              ) : null}
              <button type="button" className="pb-btn ghost" onClick={onNext}>
                Lanjut ke surat ▸
              </button>
            </div>
          </>
        ) : null}

        {error ? (
          <p className="pb-error" role="alert">
            {error}
          </p>
        ) : null}
        {step !== "done" ? (
          <button type="button" className="pb-skip" onClick={onNext}>
            lewati photobooth
          </button>
        ) : null}
      </div>
    </div>
  );
}
