"use server";

import { z } from "zod";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { canEdit, projectAccess } from "@/lib/projects/access";
import { checkSlugFor, cleanupOrphanAudio, cleanupOrphanImages, runPublish, type SlugAvailability } from "@/lib/projects/publish";
import { projectAudioPrefix, projectImagePrefix, UUID_RE } from "@/lib/projects/server";
import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { parseSpotifyTrack, spotifyTrackUrl } from "@/lib/spotify";
import { getTemplateDefinition } from "@/templates/registry";
import type { TemplateData, TemplateDefinition } from "@/templates/types";
import { validateTemplateData } from "@/templates/validate";

type FieldErrors = { path: string; message: string }[];

export type SaveDraftResult = { ok: true; savedAt: string } | { ok: false; error: string; errors?: FieldErrors };

export type PublishActionResult =
  | { ok: true; slug: string; activeUntil: string | null; isLifetime: boolean; firstPublish: boolean }
  | { ok: false; error: string; errors?: FieldErrors };

const baseSchema = z.object({
  projectId: z.string().regex(UUID_RE),
  title: z.string().trim().min(1, "Nama projek wajib diisi.").max(80, "Nama projek maksimal 80 karakter."),
  data: z.unknown(),
});

/** Batas ukuran JSON draf (mencegah penyalahgunaan penyimpanan). */
const MAX_DRAFT_BYTES = 200_000;

type Prepared =
  | { ok: true; user: CurrentUser; projectId: string; title: string; data: TemplateData; def: TemplateDefinition }
  | { ok: false; error: string; errors?: FieldErrors };

/**
 * Pemeriksaan bersama simpan & publish: login, projek milik user (RLS) dan
 * masih boleh diedit, data lolos skema template (draf atau penuh), gambar dari
 * folder projek sendiri, musik ada di pustaka.
 */
async function prepare(input: unknown, mode: "draft" | "publish"): Promise<Prepared> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };

  const parsed = baseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  const { projectId, title, data } = parsed.data;
  if (JSON.stringify(data ?? null).length > MAX_DRAFT_BYTES) return { ok: false, error: "Isi terlalu besar." };

  const supabase = await createClient();
  const { data: p } = await supabase
    .from("projects")
    .select("id, user_id, template_id, is_lifetime, active_until, pending_days, publish_deadline, first_published_at, disabled_at")
    .eq("id", projectId)
    .maybeSingle();
  if (!p || p.user_id !== user.id) return { ok: false, error: "Projek tidak ditemukan." };
  if (!canEdit(projectAccess(p))) return { ok: false, error: "Projek ini tidak bisa diedit (belum dibayar atau masa aktif habis)." };

  const { data: t } = await supabase.from("templates").select("component_key").eq("id", p.template_id).maybeSingle();
  const def = t ? getTemplateDefinition(t.component_key) : undefined;
  if (!def) return { ok: false, error: "Template tidak dikenal." };

  const result = validateTemplateData(def, data, { draft: mode === "draft", imageUrlPrefix: projectImagePrefix(projectId), audioUrlPrefix: projectAudioPrefix(projectId) });
  if (!result.ok) {
    return {
      ok: false,
      error: mode === "publish" ? "Lengkapi isian bertanda merah sebelum publish." : "Ada isian yang belum valid.",
      errors: result.errors,
    };
  }

  const music = (data as TemplateData).theme.music;
  if (music !== null && (data as TemplateData).theme.spotify) return { ok: false, error: "Pilih salah satu: musik pustaka atau lagu Spotify." };
  if (music !== null) {
    if (!UUID_RE.test(music)) return { ok: false, error: "Musik tidak valid." };
    const { data: track } = await supabase.from("music_tracks").select("id").eq("id", music).eq("is_active", true).maybeSingle();
    if (!track) return { ok: false, error: "Musik tidak tersedia." };
  }

  return { ok: true, user, projectId, title, data: data as TemplateData, def };
}

async function writeDraft(projectId: string, title: string, data: TemplateData) {
  const supabase = await createClient();
  // Sesi user: RLS memastikan projek miliknya & masih boleh diedit.
  return supabase.from("projects").update({ title, draft_data: data as unknown as Json }).eq("id", projectId).select("updated_at").maybeSingle();
}

/** Simpan draf (autosave). */
export async function saveDraft(input: { projectId: string; title: string; data: unknown }): Promise<SaveDraftResult> {
  const prep = await prepare(input, "draft");
  if (!prep.ok) return prep;
  const { data: updated, error } = await writeDraft(prep.projectId, prep.title, prep.data);
  if (error || !updated) return { ok: false, error: "Gagal menyimpan. Coba lagi." };
  return { ok: true, savedAt: updated.updated_at };
}

/** Cek ketersediaan link untuk dialog Publish. */
export async function checkSlug(input: { projectId: string; slug: string }): Promise<SlugAvailability> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  if (!UUID_RE.test(input.projectId) || typeof input.slug !== "string") return { ok: false, error: "Data tidak valid." };
  return checkSlugFor(input.projectId, input.slug.slice(0, 64));
}

/**
 * Publish: simpan draf terbaru, validasi PENUH, lalu publish_project di DB
 * (slug, salinan data tayang, mulai masa aktif di publish pertama).
 */
export async function publishProject(input: { projectId: string; title: string; slug: string; data: unknown }): Promise<PublishActionResult> {
  const prep = await prepare(input, "publish");
  if (!prep.ok) return prep;

  const slug = await checkSlugFor(prep.projectId, typeof input.slug === "string" ? input.slug.slice(0, 64) : "");
  if (!slug.ok) return slug;

  const { error: saveErr } = await writeDraft(prep.projectId, prep.title, prep.data);
  if (saveErr) return { ok: false, error: "Gagal menyimpan draf. Coba lagi." };

  const result = await runPublish({ projectId: prep.projectId, userId: prep.user.id, slug: slug.slug, data: prep.data });
  if (!result.ok) return result;

  await cleanupOrphanImages(prep.projectId, prep.def, prep.data).catch((err) => console.error("[cleanup]", err));
  await cleanupOrphanAudio(prep.projectId, prep.def, prep.data).catch((err) => console.error("[cleanup]", err));
  return result;
}

export type SpotifyCheck = { ok: true; id: string; title: string; thumbnail: string | null } | { ok: false; error: string };

/**
 * Cek link lagu Spotify lewat oEmbed publik (tanpa kunci API). Host selalu
 * open.spotify.com dan hanya ID tervalidasi yang dikirim, jadi bukan SSRF.
 */
export async function checkSpotify(input: { url: string }): Promise<SpotifyCheck> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  const id = typeof input.url === "string" && input.url.length <= 300 ? parseSpotifyTrack(input.url) : null;
  if (!id) return { ok: false, error: "Tempel link lagu Spotify (open.spotify.com/track/…)." };
  try {
    const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(spotifyTrackUrl(id))}`, {
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (res.status === 404 || res.status === 400) return { ok: false, error: "Lagu tidak ditemukan di Spotify." };
    if (!res.ok) return { ok: true, id, title: "Lagu Spotify", thumbnail: null };
    const body = (await res.json()) as { title?: unknown; thumbnail_url?: unknown };
    const thumb = typeof body.thumbnail_url === "string" && body.thumbnail_url.startsWith("https://") ? body.thumbnail_url : null;
    return { ok: true, id, title: typeof body.title === "string" ? body.title.slice(0, 120) : "Lagu Spotify", thumbnail: thumb };
  } catch {
    // Spotify tidak terjangkau: ID tetap valid formatnya, simpan saja.
    return { ok: true, id, title: "Lagu Spotify", thumbnail: null };
  }
}
