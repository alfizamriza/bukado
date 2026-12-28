import { randomUUID } from "node:crypto";
import sharp, { type OutputInfo } from "sharp";
import { getCurrentUser } from "@/lib/auth";
import { canEdit, projectAccess } from "@/lib/projects/access";
import { MAX_IMAGES_PER_PROJECT, PROJECT_IMAGES_BUCKET, projectImagePrefix, UUID_RE } from "@/lib/projects/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** File mentah maksimal (browser sudah memperkecil; ini batas pengaman). */
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
/** Sisi terpanjang hasil akhir. */
const MAX_EDGE = 2000;
/** Tolak gambar raksasa sebelum di-decode (decompression bomb). */
const MAX_INPUT_PIXELS = 50_000_000;
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "heif", "avif", "gif"]);

const json = (body: unknown, status = 200) => Response.json(body, { status });

/**
 * Upload gambar projek.
 * Urutan pemeriksaan: login → asal request → projek milik user & boleh diedit
 * → kuota → ukuran → isi file benar-benar gambar (di-decode sharp) → ditulis
 * ulang ke WebP (metadata/EXIF dibuang) → disimpan dengan service role.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/projects/[projectId]/images">) {
  const { projectId } = await ctx.params;
  if (!UUID_RE.test(projectId)) return json({ error: "Projek tidak valid." }, 400);

  // Perlindungan CSRF tambahan (selain cookie SameSite=Lax): harus dari situs ini.
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return json({ error: "Asal permintaan tidak diizinkan." }, 403);

  const user = await getCurrentUser();
  if (!user) return json({ error: "Sesi berakhir. Silakan masuk lagi." }, 401);

  const supabase = await createClient();
  const { data: p } = await supabase
    .from("projects")
    .select("id, user_id, is_lifetime, active_until, pending_days, publish_deadline, first_published_at, disabled_at")
    .eq("id", projectId)
    .maybeSingle();
  // RLS admin bisa membaca semua projek; upload tetap hanya untuk pemilik.
  if (!p || p.user_id !== user.id) return json({ error: "Projek tidak ditemukan." }, 404);
  if (!canEdit(projectAccess(p))) return json({ error: "Projek ini tidak bisa diedit." }, 403);

  const db = createAdminClient();
  const { count } = await db.from("project_images").select("id", { count: "exact", head: true }).eq("project_id", projectId);
  if ((count ?? 0) >= MAX_IMAGES_PER_PROJECT) {
    return json({ error: `Batas ${MAX_IMAGES_PER_PROJECT} gambar per projek tercapai.` }, 429);
  }

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_UPLOAD_BYTES + 64_000) return json({ error: "File terlalu besar (maks. 8 MB)." }, 413);

  let file: File | null = null;
  try {
    const form = await request.formData();
    const value = form.get("file");
    file = value instanceof File ? value : null;
  } catch {
    return json({ error: "Data upload tidak valid." }, 400);
  }
  if (!file || file.size === 0) return json({ error: "Pilih file gambar." }, 400);
  if (file.size > MAX_UPLOAD_BYTES) return json({ error: "File terlalu besar (maks. 8 MB)." }, 413);

  let output: { data: Buffer; info: OutputInfo };
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const image = sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, animated: false });
    const meta = await image.metadata();
    if (!meta.format || !ALLOWED_FORMATS.has(meta.format)) return json({ error: "Format gambar tidak didukung." }, 415);
    output = await image
      .rotate() // ikuti orientasi EXIF, lalu metadata dibuang oleh encoder
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
      // effort 6 + smartSubsample: file lebih kecil pada kualitas visual yang sama.
      .webp({ quality: 86, effort: 6, smartSubsample: true })
      .toBuffer({ resolveWithObject: true });
  } catch {
    return json({ error: "File bukan gambar yang valid." }, 415);
  }

  const path = `${projectId}/${randomUUID()}.webp`;
  const { error: upErr } = await db.storage
    .from(PROJECT_IMAGES_BUCKET)
    .upload(path, output.data, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
  if (upErr) {
    console.error("[upload] storage", upErr.message);
    return json({ error: "Gagal menyimpan gambar. Coba lagi." }, 500);
  }

  const { error: rowErr } = await db.from("project_images").insert({
    project_id: projectId,
    user_id: user.id,
    path,
    bytes: output.info.size,
    width: output.info.width,
    height: output.info.height,
  });
  if (rowErr) {
    await db.storage.from(PROJECT_IMAGES_BUCKET).remove([path]);
    console.error("[upload] db", rowErr.message);
    return json({ error: "Gagal menyimpan gambar. Coba lagi." }, 500);
  }

  return json({ url: projectImagePrefix(projectId) + path.split("/")[1], width: output.info.width, height: output.info.height }, 201);
}
