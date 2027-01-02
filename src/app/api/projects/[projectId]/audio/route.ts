import { randomUUID } from "node:crypto";
import { readVoice, VOICE_MAX_BYTES, VOICE_MAX_SECONDS, wrapPcm } from "@/lib/audio/wav";
import { getCurrentUser } from "@/lib/auth";
import { canEdit, projectAccess } from "@/lib/projects/access";
import { MAX_AUDIO_PER_PROJECT, PROJECT_AUDIO_BUCKET, projectAudioPrefix, UUID_RE } from "@/lib/projects/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const json = (body: unknown, status = 200) => Response.json(body, { status });

/**
 * Upload rekaman suara projek. Urutan pemeriksaan sama dengan upload gambar:
 * login → asal request → projek milik user & boleh diedit → kuota → ukuran →
 * isi file benar-benar WAV mono 16 kHz → ditulis ulang dengan kepala baru
 * (metadata dibuang) → disimpan dengan service role.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/projects/[projectId]/audio">) {
  const { projectId } = await ctx.params;
  if (!UUID_RE.test(projectId)) return json({ error: "Projek tidak valid." }, 400);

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
  const { count, error: countErr } = await db.from("project_audio").select("id", { count: "exact", head: true }).eq("project_id", projectId);
  if (countErr) {
    console.error("[audio] kuota", countErr.message);
    return json({ error: "Rekaman suara belum bisa disimpan. Coba lagi nanti." }, 503);
  }
  if ((count ?? 0) >= MAX_AUDIO_PER_PROJECT) return json({ error: `Batas ${MAX_AUDIO_PER_PROJECT} rekaman per projek tercapai.` }, 429);

  const tooBig = `Rekaman terlalu panjang (maks. ${VOICE_MAX_SECONDS} detik).`;
  if (Number(request.headers.get("content-length") ?? 0) > VOICE_MAX_BYTES + 64_000) return json({ error: tooBig }, 413);

  let file: File | null = null;
  try {
    const value = (await request.formData()).get("file");
    file = value instanceof File ? value : null;
  } catch {
    return json({ error: "Data upload tidak valid." }, 400);
  }
  if (!file || file.size === 0) return json({ error: "Rekaman kosong." }, 400);
  if (file.size > VOICE_MAX_BYTES + 4096) return json({ error: tooBig }, 413);

  const voice = readVoice(new Uint8Array(await file.arrayBuffer()));
  if (!voice) return json({ error: "File bukan rekaman suara yang valid." }, 415);
  if (voice.seconds > VOICE_MAX_SECONDS) return json({ error: tooBig }, 413);
  const bytes = wrapPcm(voice.pcm);

  const path = `${projectId}/${randomUUID()}.wav`;
  const { error: upErr } = await db.storage.from(PROJECT_AUDIO_BUCKET).upload(path, bytes, { contentType: "audio/wav", cacheControl: "31536000", upsert: false });
  if (upErr) {
    console.error("[audio] storage", upErr.message);
    return json({ error: "Gagal menyimpan rekaman. Coba lagi." }, 500);
  }

  const { error: rowErr } = await db.from("project_audio").insert({ project_id: projectId, user_id: user.id, path, bytes: bytes.byteLength, seconds: Math.ceil(voice.seconds) });
  if (rowErr) {
    await db.storage.from(PROJECT_AUDIO_BUCKET).remove([path]);
    console.error("[audio] db", rowErr.message);
    return json({ error: "Gagal menyimpan rekaman. Coba lagi." }, 500);
  }

  return json({ url: projectAudioPrefix(projectId) + path.split("/")[1] }, 201);
}
