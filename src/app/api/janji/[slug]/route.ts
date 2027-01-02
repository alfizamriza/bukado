import { randomUUID } from "node:crypto";
import sharp, { type OutputInfo } from "sharp";
import { acceptedKinds, JANJI_BUCKET, MAX_JANJI_PER_KIND, MAX_SIGNATURE_BYTES, MAX_WISH_CHARS } from "@/lib/janji/server";
import { projectAccess } from "@/lib/projects/access";
import { hitRateLimit } from "@/lib/rate-limit";
import { validateSlug } from "@/lib/slug";
import { createAdminClient } from "@/lib/supabase/admin";

const MAX_EDGE = 1200;
const MAX_INPUT_PIXELS = 16_000_000;
const RATE_MAX = 5;
const RATE_WINDOW_MS = 60_000;

const json = (body: unknown, status = 200) => Response.json(body, { status });

/**
 * Kiriman PENERIMA kado Janji Tahun Baru atau undangan Misi Si Jaring (tanpa login): tanda tangan (PNG) atau harapan 2027 (teks, hanya Janji).
 * Urutan: asal request → batas laju IP → kado ada, template benar, sudah publish, masa aktif
 * berjalan → batas laju kado → jenis kiriman → kuota per jenis → isi (gambar di-decode sharp
 * dan ditulis ulang ke PNG tanpa metadata; teks dipangkas & dibatasi) → bucket privat / tabel.
 */
export async function POST(request: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug: rawSlug } = await ctx.params;
  const v = validateSlug(decodeURIComponent(rawSlug));
  if (!v.ok) return json({ error: "Kado tidak ditemukan." }, 404);

  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return json({ error: "Asal permintaan tidak diizinkan." }, 403);

  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "unknown";
  if (hitRateLimit(`janji-ip:${ip}`, RATE_MAX, RATE_WINDOW_MS)) return json({ error: "Terlalu sering. Coba lagi sebentar lagi." }, 429);

  const db = createAdminClient();
  const { data: p } = await db
    .from("projects")
    .select("id, template_id, published_data, is_lifetime, active_until, pending_days, publish_deadline, first_published_at, disabled_at")
    .eq("slug", v.slug)
    .maybeSingle();
  if (!p) return json({ error: "Kado tidak ditemukan." }, 404);

  const { data: t } = await db.from("templates").select("component_key").eq("id", p.template_id).maybeSingle();
  const kinds = acceptedKinds(t?.component_key);
  if (!kinds.length) return json({ error: "Kado tidak ditemukan." }, 404);

  const access = projectAccess(p);
  if (!p.published_data || (access.state !== "active" && access.state !== "lifetime")) {
    return json({ error: "Kado ini sedang tidak bisa menerima kiriman." }, 403);
  }

  if (hitRateLimit(`janji-proj:${p.id}`, RATE_MAX, RATE_WINDOW_MS)) return json({ error: "Terlalu sering. Coba lagi sebentar lagi." }, 429);

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_SIGNATURE_BYTES + 64_000) return json({ error: "Kiriman terlalu besar (maks. 1 MB)." }, 413);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "Data kiriman tidak valid." }, 400);
  }
  const kind = form.get("kind");
  if ((kind !== "signature" && kind !== "wish") || !kinds.includes(kind)) return json({ error: "Jenis kiriman tidak dikenal." }, 400);

  const { count } = await db.from("janji_responses").select("id", { count: "exact", head: true }).eq("project_id", p.id).eq("kind", kind);
  if ((count ?? 0) >= MAX_JANJI_PER_KIND) return json({ error: "Kuota kiriman kado ini sudah penuh." }, 429);

  if (kind === "wish") {
    const raw = form.get("text");
    const text = typeof raw === "string" ? raw.trim() : "";
    if (!text) return json({ error: "Harapan masih kosong." }, 400);
    if (text.length > MAX_WISH_CHARS) return json({ error: `Harapan maksimal ${MAX_WISH_CHARS} karakter.` }, 400);
    const { error } = await db.from("janji_responses").insert({ project_id: p.id, kind, text, path: null });
    if (error) {
      console.error("[janji] db", error.message);
      return json({ error: "Gagal mengirim harapan. Coba lagi." }, 500);
    }
    return json({ ok: true }, 201);
  }

  const value = form.get("file");
  const file = value instanceof File ? value : null;
  if (!file || file.size === 0) return json({ error: "Tanda tangan kosong." }, 400);
  if (file.size > MAX_SIGNATURE_BYTES) return json({ error: "Kiriman terlalu besar (maks. 1 MB)." }, 413);

  let output: { data: Buffer; info: OutputInfo };
  try {
    output = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: MAX_INPUT_PIXELS, animated: false })
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .png({ compressionLevel: 9 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    return json({ error: "Tanda tangan bukan gambar yang valid." }, 400);
  }

  const path = `${p.id}/${randomUUID()}.png`;
  const { error: upErr } = await db.storage.from(JANJI_BUCKET).upload(path, output.data, { contentType: "image/png", upsert: false });
  if (upErr) {
    console.error("[janji] storage", upErr.message);
    return json({ error: "Gagal mengirim tanda tangan. Coba lagi." }, 500);
  }
  const { error: rowErr } = await db.from("janji_responses").insert({ project_id: p.id, kind, path, text: null });
  if (rowErr) {
    await db.storage.from(JANJI_BUCKET).remove([path]);
    console.error("[janji] db", rowErr.message);
    return json({ error: "Gagal mengirim tanda tangan. Coba lagi." }, 500);
  }
  return json({ ok: true }, 201);
}
