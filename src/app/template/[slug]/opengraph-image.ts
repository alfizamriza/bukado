import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { getCatalog } from "@/lib/catalog";

export const alt = "Pratinjau template Bukado";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

/** Lubang foto pada polaroid di assets/og-template.jpg. */
const PHOTO = { left: 696, top: 42, width: 356, height: 475 };

/** Gambar pratinjau link (WhatsApp, dsb.): thumbnail template ditempel di polaroid. JPEG karena WhatsApp membatasi ukuran. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const template = (await getCatalog()).templates.find((t) => t.slug === slug);
  const photo = template?.thumbnailUrl ? await loadPhoto(template.thumbnailUrl) : null;
  const image = photo
    ? await sharp(await readFile(join(process.cwd(), "assets/og-template.jpg")))
        .composite([{ input: photo, left: PHOTO.left, top: PHOTO.top }])
        .jpeg({ quality: 82, mozjpeg: true })
        .toBuffer()
    : // Template tanpa thumbnail unggahan: pakai gambar umum Bukado.
      await readFile(join(process.cwd(), "src/app/opengraph-image.jpg"));
  return new Response(new Uint8Array(image), { headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
}

async function loadPhoto(url: string): Promise<Buffer | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    return await sharp(await res.arrayBuffer()).resize(PHOTO.width, PHOTO.height, { fit: "cover" }).toBuffer();
  } catch {
    return null; // Pratinjau tidak boleh gagal hanya karena foto tidak terunduh.
  }
}
