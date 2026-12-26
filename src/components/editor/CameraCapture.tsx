"use client";

import { useEffect, useRef, useState } from "react";
import { startCamera, type CameraSession } from "@/templates/photobooth-ultah/booth/camera";

/**
 * Jendela kamera depan untuk mengambil satu foto di editor. Hasilnya diteruskan
 * sebagai File ke alur potong + unggah yang sama dengan unggahan biasa.
 * Kamera tidak tersedia → `onUnavailable` (pemanggil membuka pemilih file).
 */
export function CameraCapture({ onCapture, onClose, onUnavailable }: { onCapture: (f: File) => void; onClose: () => void; onUnavailable: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const session = useRef<CameraSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const v = video.current;
    if (!v) return;
    void startCamera(v).then((s) => {
      if (cancelled) {
        if (s.mode === "camera") s.stop();
        return;
      }
      session.current = s;
      if (s.mode === "file") onUnavailable();
      else setReady(true);
    });
    return () => {
      cancelled = true;
      if (session.current?.mode === "camera") session.current.stop();
    };
  }, [onUnavailable]);

  const capture = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const ctx = c.getContext("2d")!;
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1); // simpan seperti yang terlihat di cermin
    ctx.drawImage(v, 0, 0);
    c.toBlob((b) => b && onCapture(new File([b], "kamera.jpg", { type: "image/jpeg" })), "image/jpeg", 0.92);
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/80 p-4" role="dialog" aria-modal="true" aria-label="Ambil foto dengan kamera">
      <div className="grid w-full max-w-md gap-3 rounded-3xl bg-white p-4">
        <video ref={video} playsInline muted className="aspect-[4/3] w-full -scale-x-100 rounded-2xl bg-ink object-cover" />
        {!ready ? <p className="text-center text-sm text-muted">Menyalakan kamera…</p> : null}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-outline px-4 py-2 text-sm" onClick={onClose}>
            Batal
          </button>
          <button type="button" className="btn btn-primary px-4 py-2 text-sm" disabled={!ready} onClick={capture}>
            Jepret 📸
          </button>
        </div>
      </div>
    </div>
  );
}
