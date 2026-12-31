"use client";

import { useEffect, useRef, useState } from "react";
import { LoadingButton } from "@/components/ui/LoadingButton";
import { canvasToBlob } from "@/lib/image-compress";

/** Sisi terpanjang hasil crop (server memperkecil lagi bila perlu). */
const OUTPUT_EDGE = 1600;
const FRAME_EDGE = 320;

type Props = {
  file: File;
  /** lebar / tinggi */
  aspect: number;
  onCancel: () => void;
  onDone: (blob: Blob) => void;
};

/**
 * Dialog crop sederhana: geser gambar (drag/sentuh) dan zoom, rasio mengikuti
 * field template. Hasil di-encode JPEG di browser; server menulis ulang ke WebP.
 */
export function ImageCropper({ file, aspect, onCancel, onDone }: Props) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const frameW = aspect >= 1 ? FRAME_EDGE : Math.round(FRAME_EDGE * aspect);
  const frameH = aspect >= 1 ? Math.round(FRAME_EDGE / aspect) : FRAME_EDGE;

  useEffect(() => {
    let cancelled = false;
    const url = URL.createObjectURL(file);
    const image = new Image();
    // Abaikan hasil efek yang sudah dibersihkan (mis. StrictMode menjalankan efek dua kali).
    image.onload = () => {
      if (!cancelled) setImg(image);
    };
    image.onerror = () => {
      if (!cancelled) setFailed(true);
    };
    image.src = url;
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  // Skala dasar: gambar menutupi bingkai penuh (cover).
  const baseScale = img ? Math.max(frameW / img.naturalWidth, frameH / img.naturalHeight) : 1;
  const scale = baseScale * zoom;
  const drawW = img ? img.naturalWidth * scale : 0;
  const drawH = img ? img.naturalHeight * scale : 0;
  const clamp = (o: { x: number; y: number }) => ({
    x: Math.min(0, Math.max(frameW - drawW, o.x)),
    y: Math.min(0, Math.max(frameH - drawH, o.y)),
  });
  // Posisi default: tengah.
  const pos = clamp({ x: offset.x + (frameW - drawW) / 2, y: offset.y + (frameH - drawH) / 2 });

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const nx = drag.current.ox + e.clientX - drag.current.x;
    const ny = drag.current.oy + e.clientY - drag.current.y;
    // Simpan offset relatif terhadap posisi tengah, sudah dibatasi.
    const c = clamp({ x: nx + (frameW - drawW) / 2, y: ny + (frameH - drawH) / 2 });
    setOffset({ x: c.x - (frameW - drawW) / 2, y: c.y - (frameH - drawH) / 2 });
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const confirm = () => {
    if (!img) return;
    setBusy(true);
    const outW = aspect >= 1 ? OUTPUT_EDGE : Math.round(OUTPUT_EDGE * aspect);
    const outH = aspect >= 1 ? Math.round(OUTPUT_EDGE / aspect) : OUTPUT_EDGE;
    // Area sumber (piksel asli) yang terlihat di bingkai.
    const sx = -pos.x / scale;
    const sy = -pos.y / scale;
    const sw = frameW / scale;
    const sh = frameH / scale;
    // Jangan memperbesar melebihi resolusi asli.
    const ratio = Math.min(1, sw / outW);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(outW * ratio));
    canvas.height = Math.max(1, Math.round(outH * ratio));
    const ctx = canvas.getContext("2d");
    if (!ctx) return setBusy(false);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    // WebP kualitas tinggi: lebih kecil dari JPEG 0.9 tanpa beda yang terlihat.
    canvasToBlob(canvas)
      .then(onDone)
      .catch(() => undefined)
      .finally(() => setBusy(false));
  };

  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="m-auto w-[min(92vw,420px)] rounded-3xl bg-white p-5 shadow-2xl backdrop:bg-ink/60"
      aria-label="Atur posisi gambar"
    >
      <h2 className="font-heading text-xl font-extrabold text-ink">Atur posisi gambar</h2>
      <p className="mt-1 text-sm text-muted">Geser gambar dan atur zoom sampai pas di bingkai.</p>

      <div className="mt-4 grid place-items-center">
        {failed ? (
          <p className="rounded-2xl bg-accent/10 p-4 text-sm text-ink">
            Gambar tidak bisa dibuka di browser ini. Gunakan JPG, PNG, atau WebP.
          </p>
        ) : (
          <div
            className="relative touch-none overflow-hidden rounded-2xl bg-lavender/60 ring-2 ring-primary"
            style={{ width: frameW, height: frameH, cursor: img ? "grab" : "wait" }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {img ? (
              // eslint-disable-next-line @next/next/no-img-element -- pratinjau blob lokal
              <img
                src={img.src}
                alt=""
                draggable={false}
                className="pointer-events-none absolute max-w-none select-none"
                style={{ width: drawW, height: drawH, left: pos.x, top: pos.y }}
              />
            ) : null}
          </div>
        )}
      </div>

      <label className="mt-4 flex items-center gap-3 text-sm font-bold text-ink">
        Zoom
        <input
          type="range"
          min={1}
          max={3}
          step={0.01}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="flex-1 accent-primary"
          disabled={!img}
        />
      </label>

      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn btn-outline" onClick={onCancel}>
          Batal
        </button>
        <LoadingButton className="btn btn-primary" onClick={confirm} pending={busy} pendingText="Memproses…" disabled={!img}>
          Pakai gambar
        </LoadingButton>
      </div>
    </dialog>
  );
}
