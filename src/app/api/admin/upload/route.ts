import { randomUUID } from "node:crypto";
import { revalidateTag } from "next/cache";
import sharp from "sharp";
import { z } from "zod";
import { looksLikeMp3 } from "@/lib/admin/form";
import { logAdmin } from "@/lib/admin/server";
import { getCurrentUser } from "@/lib/auth";
import { CATALOG_TAG } from "@/lib/catalog";
import { createAdminClient } from "@/lib/supabase/admin";

/*
 * Upload admin: thumbnail template & file musik. Ditulis dengan secret key
 * (bucket tidak punya policy tulis untuk klien) SETELAH role admin dicek dari DB.
 */

const MAX_THUMB_BYTES = 8 * 1024 * 1024;
const MAX_MUSIC_BYTES = 10 * 1024 * 1024;
const THUMB_FORMATS = new Set(["jpeg", "png", "webp", "avif"]);

const json = (body: unknown, status = 200) => Response.json(body, { status });

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return json({ error: "Asal permintaan tidak diizinkan." }, 403);

  const user = await getCurrentUser();
  if (!user) return json({ error: "Sesi berakhir. Silakan masuk lagi." }, 401);
  if (user.role !== "admin") return json({ error: "Akses ditolak." }, 403);

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_MUSIC_BYTES + 64_000) return json({ error: "File terlalu besar." }, 413);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "Data upload tidak valid." }, 400);
  }
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return json({ error: "Pilih file dulu." }, 400);
  const db = createAdminClient();

  if (form.get("kind") === "thumbnail") {
    const templateId = z.string().uuid().safeParse(form.get("templateId"));
    if (!templateId.success) return json({ error: "Template tidak valid." }, 400);
    if (file.size > MAX_THUMB_BYTES) return json({ error: "Gambar terlalu besar (maks. 8 MB)." }, 413);
    const { data: tpl } = await db.from("templates").select("id, thumbnail_path").eq("id", templateId.data).maybeSingle();
    if (!tpl) return json({ error: "Template tidak ditemukan." }, 404);

    let out: Buffer;
    try {
      const img = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 50_000_000 });
      const meta = await img.metadata();
      if (!meta.format || !THUMB_FORMATS.has(meta.format)) return json({ error: "Format gambar tidak didukung (JPG/PNG/WebP/AVIF)." }, 415);
      out = await img.rotate().resize(1200, 1600, { fit: "inside", withoutEnlargement: true }).webp({ quality: 86, effort: 6, smartSubsample: true }).toBuffer();
    } catch {
      return json({ error: "File bukan gambar yang valid." }, 415);
    }

    const path = `${tpl.id}/${randomUUID()}.webp`;
    const up = await db.storage.from("template-thumbnails").upload(path, out, { contentType: "image/webp", cacheControl: "31536000" });
    if (up.error) return json({ error: "Gagal menyimpan gambar." }, 500);
    const { error } = await db.from("templates").update({ thumbnail_path: path }).eq("id", tpl.id);
    if (error) {
      await db.storage.from("template-thumbnails").remove([path]);
      return json({ error: "Gagal menyimpan gambar." }, 500);
    }
    // File lama milik template ini dihapus; path di luar folder template tidak disentuh.
    if (tpl.thumbnail_path?.startsWith(`${tpl.id}/`)) await db.storage.from("template-thumbnails").remove([tpl.thumbnail_path]);
    await logAdmin(user.id, "template.thumbnail", "templates", tpl.id, { path });
    revalidateTag(CATALOG_TAG, { expire: 0 });
    return json({ ok: true, path });
  }

  if (form.get("kind") === "music") {
    const meta = z
      .object({ title: z.string().trim().min(1).max(80), artist: z.string().trim().max(80).transform((v) => v || null) })
      .safeParse({ title: form.get("title"), artist: form.get("artist") ?? "" });
    if (!meta.success) return json({ error: "Judul wajib diisi (maks. 80 karakter)." }, 400);
    if (file.size > MAX_MUSIC_BYTES) return json({ error: "File musik terlalu besar (maks. 10 MB)." }, 413);
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!looksLikeMp3(bytes.subarray(0, 4))) return json({ error: "File harus MP3." }, 415);

    const path = `${randomUUID()}.mp3`;
    const up = await db.storage.from("music").upload(path, bytes, { contentType: "audio/mpeg", cacheControl: "31536000" });
    if (up.error) return json({ error: "Gagal menyimpan musik." }, 500);
    const { data, error } = await db.from("music_tracks").insert({ ...meta.data, file_path: path }).select("id").single();
    if (error) {
      await db.storage.from("music").remove([path]);
      return json({ error: "Gagal menyimpan musik." }, 500);
    }
    await logAdmin(user.id, "music.create", "music_tracks", data.id, { ...meta.data, path });
    return json({ ok: true, id: data.id });
  }

  return json({ error: "Jenis upload tidak dikenal." }, 400);
}
