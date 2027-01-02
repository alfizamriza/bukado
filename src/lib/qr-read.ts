/** Pindai SVG QR di browser pada beberapa ukuran. true bila semuanya terbaca sebagai `text`. */
export async function readsBack(svg: string, text: string): Promise<boolean> {
  const { default: jsQR } = await import("jsqr");
  const src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;
    for (const size of [600, 420, 700]) {
      canvas.width = canvas.height = size;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      if (jsQR(ctx.getImageData(0, 0, size, size).data, size, size)?.data !== text) return false;
    }
    return true;
  } finally {
    URL.revokeObjectURL(src);
  }
}
