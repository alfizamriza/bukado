/*
 * Kamera depan untuk photobooth. Tanpa getUserMedia (browser lama, in-app
 * browser, izin ditolak) → mode "file": pengguna memilih/mengambil foto lewat input file.
 */
export type CameraSession = { mode: "camera"; stop: () => void } | { mode: "file" };

export async function startCamera(video: HTMLVideoElement): Promise<CameraSession> {
  const media = typeof navigator !== "undefined" ? navigator.mediaDevices : undefined;
  if (!media?.getUserMedia) return { mode: "file" };
  try {
    const stream = await media.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    await video.play();
    return {
      mode: "camera",
      stop: () => {
        stream.getTracks().forEach((t) => t.stop());
        video.srcObject = null;
      },
    };
  } catch {
    return { mode: "file" };
  }
}

/** Potong sumber gambar ke rasio frame (cover) ke kanvas baru; `mirror` untuk kamera depan. */
export function cropToFrame(src: CanvasImageSource & { width?: number; height?: number; videoWidth?: number; videoHeight?: number }, w: number, h: number, mirror = false): HTMLCanvasElement {
  const sw = src.videoWidth || (src.width as number);
  const sh = src.videoHeight || (src.height as number);
  const scale = Math.max(w / sw, h / sh);
  const dw = sw * scale, dh = sh * scale;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  if (mirror) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(src, (w - dw) / 2, (h - dh) / 2, dw, dh);
  return c;
}
