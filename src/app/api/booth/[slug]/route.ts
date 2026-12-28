import { randomUUID } from "node:crypto";
import sharp, { type OutputInfo } from "sharp";
import { BOOTH_BUCKET, BOOTH_TEMPLATE_KEY, MAX_STRIP_BYTES, MAX_STRIPS } from "@/lib/booth/server";
import { projectAccess } from "@/lib/projects/access";
import { hitRateLimit } from "@/lib/rate-limit";
import { validateSlug } from "@/lib/slug";
import { createAdminClient } from "@/lib/supabase/admin";

const MAX_EDGE = 3600;
const MAX_INPUT_PIXELS = 40_000_000;
const RATE_MAX = 5;
const RATE_WINDOW_MS = 60_000;

const json = (body: unknown, status = 200) => Response.json(body, { status });

/**
 * Unggah strip photobooth dari PENERIMA kado (tanpa login).
 * Urutan: asal request → batas laju (IP & kado) → kado ada, template photobooth,
 * sudah publish, masa aktif berjalan → kuota → ukuran → isi benar-benar gambar
 * (di-decode sharp, ditulis ulang ke JPEG tanpa metadata) → bucket privat.
 */
export async function POST(request: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug: rawSlug } = await ctx.params;
  const v = validateSlug(decodeURIComponent(rawSlug));
  if (!v.ok) return json({ error: "Kado tidak ditemukan." }, 404);

  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return json({ error: "Asal permintaan tidak diizinkan." }, 403);

  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "unknown";
  if (hitRateLimit(`booth-ip:${ip}`, RATE_MAX, RATE_WINDOW_MS)) return json({ error: "Terlalu sering. Coba lagi sebentar lagi." }, 429);

  const db = createAdminClient();
  const { data: p } = await db
    .from("projects")
    .select("id, template_id, published_data, is_lifetime, active_until, pending_days, publish_deadline, first_published_at, disabled_at")
    .eq("slug", v.slug)
    .maybeSingle();
  if (!p) return json({ error: "Kado tidak ditemukan." }, 404);

  const { data: t } = await db.from("templates").select("component_key").eq("id", p.template_id).maybeSingle();
  if (t?.component_key !== BOOTH_TEMPLATE_KEY) return json({ error: "Kado tidak ditemukan." }, 404);

  const access = projectAccess(p);
  if (!p.published_data || (access.state !== "active" && access.state !== "lifetime")) {
    return json({ error: "Kado ini sedang tidak bisa menerima foto." }, 403);
  }

  if (hitRateLimit(`booth-proj:${p.id}`, RATE_MAX, RATE_WINDOW_MS)) return json({ error: "Terlalu sering. Coba lagi sebentar lagi." }, 429);

  const { count } = await db.from("booth_strips").select("id", { count: "exact", head: true }).eq("project_id", p.id);
  if ((count ?? 0) >= MAX_STRIPS) return json({ error: "Kuota strip kado ini sudah penuh." }, 429);

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_STRIP_BYTES + 64_000) return json({ error: "Foto terlalu besar (maks. 6 MB)." }, 413);

  let file: File | null = null;
  try {
    const value = (await request.formData()).get("strip");
    file = value instanceof File ? value : null;
  } catch {
    return json({ error: "Data unggahan tidak valid." }, 400);
  }
  if (!file || file.size === 0) return json({ error: "Strip kosong." }, 400);
  if (file.size > MAX_STRIP_BYTES) return json({ error: "Foto terlalu besar (maks. 6 MB)." }, 413);

  let output: { data: Buffer; info: OutputInfo };
  try {
    output = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: MAX_INPUT_PIXELS, animated: false })
      .rotate()
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
      // mozjpeg: ±10–20% lebih kecil pada kualitas yang sama.
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });
  } catch {
    return json({ error: "File bukan gambar yang valid." }, 400);
  }

  const path = `${p.id}/${randomUUID()}.jpg`;
  const { error: upErr } = await db.storage.from(BOOTH_BUCKET).upload(path, output.data, { contentType: "image/jpeg", upsert: false });
  if (upErr) {
    console.error("[booth] storage", upErr.message);
    return json({ error: "Gagal mengirim strip. Coba lagi." }, 500);
  }
  const { error: rowErr } = await db.from("booth_strips").insert({
    project_id: p.id,
    path,
    bytes: output.info.size,
    width: output.info.width,
    height: output.info.height,
  });
  if (rowErr) {
    await db.storage.from(BOOTH_BUCKET).remove([path]);
    console.error("[booth] db", rowErr.message);
    return json({ error: "Gagal mengirim strip. Coba lagi." }, 500);
  }
  return json({ ok: true }, 201);
}
