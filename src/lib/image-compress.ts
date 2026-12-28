/*
 * Kompres gambar di browser sebelum diunggah: diperkecil ke ukuran yang
 * memang dipakai lalu disimpan sebagai WebP kualitas tinggi (0.92, secara
 * visual tidak berbeda). File jadi jauh lebih kecil, upload lebih cepat, dan
 * tidak terbentur batas body request hosting (Vercel 4,5 MB).
 * Server tetap memeriksa & menulis ulang gambar dengan sharp.
 */

/** Kualitas default: cukup tinggi agar tidak terlihat bedanya, tetap jauh lebih kecil dari JPEG kamera. */
export const VISUAL_QUALITY = 0.92;

/** Ukuran baru yang muat di dalam maxWidth × maxHeight dengan rasio tetap; tidak pernah memperbesar. */
export function fitInside(width: number, height: number, maxWidth: number, maxHeight: number): { width: number; height: number } {
  const ratio = Math.min(1, maxWidth / width, maxHeight / height);
  return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) };
}

/** Canvas → WebP; browser yang belum bisa menyandikan WebP (Safari lama) memakai JPEG. */
export async function canvasToBlob(canvas: HTMLCanvasElement, quality = VISUAL_QUALITY): Promise<Blob> {
  const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  const webp = await encode("image/webp");
  if (webp && webp.type === "image/webp") return webp;
  const jpeg = await encode("image/jpeg");
  if (!jpeg) throw new Error("Gagal memproses gambar.");
  return jpeg;
}

async function decode(file: Blob): Promise<{ source: CanvasImageSource; width: number; height: number; close: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      /* lanjut ke <img> */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

/**
 * Perkecil & kompres gambar. GIF/SVG/non-gambar dikembalikan apa adanya.
 * Bila hasilnya tidak lebih kecil dan ukurannya sudah pas, file asli yang dipakai.
 */
export async function compressImage(file: File, opts: { maxWidth: number; maxHeight: number; quality?: number }): Promise<File> {
  if (!/^image\/(jpeg|png|webp|avif|heic|heif)$/.test(file.type)) return file;
  const img = await decode(file);
  try {
    const size = fitInside(img.width, img.height, opts.maxWidth, opts.maxHeight);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img.source, 0, 0, size.width, size.height);
    const blob = await canvasToBlob(canvas, opts.quality);
    const resized = size.width !== img.width || size.height !== img.height;
    if (!resized && blob.size >= file.size) return file;
    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "gambar"}.${ext}`, { type: blob.type });
  } finally {
    img.close();
  }
}
