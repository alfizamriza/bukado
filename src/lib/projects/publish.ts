import "server-only";
import { validateSlug } from "@/lib/slug";
import { createAdminClient } from "@/lib/supabase/admin";
import { collectAudioUrls, collectImageUrls } from "@/templates/editor-model";
import type { TemplateData, TemplateDefinition } from "@/templates/types";
import { PROJECT_AUDIO_BUCKET, PROJECT_IMAGES_BUCKET, projectAudioPrefix, projectImagePrefix } from "./server";

/** Slug tersedia untuk projek ini? (unik di projects.slug + riwayat slug projek lain) */
export async function isSlugAvailable(slug: string, projectId: string): Promise<boolean> {
  const db = createAdminClient();
  const [{ data: taken }, { data: history }] = await Promise.all([
    db.from("projects").select("id").eq("slug", slug).neq("id", projectId).limit(1),
    db.from("project_slug_history").select("project_id").eq("old_slug", slug).neq("project_id", projectId).limit(1),
  ]);
  return !taken?.length && !history?.length;
}

export type SlugAvailability = { ok: true; slug: string } | { ok: false; error: string };

export async function checkSlugFor(projectId: string, raw: string): Promise<SlugAvailability> {
  const v = validateSlug(raw);
  if (!v.ok) return v;
  return (await isSlugAvailable(v.slug, projectId)) ? v : { ok: false, error: "Link ini sudah dipakai. Coba yang lain." };
}

const PUBLISH_ERRORS: Record<string, string> = {
  not_found: "Projek tidak ditemukan.",
  disabled: "Projek ini dinonaktifkan oleh admin.",
  not_editable: "Masa aktif sudah berakhir. Perpanjang dulu untuk publish.",
  slug_invalid: "Format link tidak valid.",
  slug_taken: "Link ini sudah dipakai. Coba yang lain.",
  slug_limit: "Link sudah diganti terlalu sering (maks. 5 kali).",
};

export type PublishResult =
  | { ok: true; slug: string; activeUntil: string | null; isLifetime: boolean; firstPublish: boolean }
  | { ok: false; error: string };

/** Jalankan publish_project (transaksi di DB). Data WAJIB sudah divalidasi penuh. */
export async function runPublish(params: { projectId: string; userId: string; slug: string; data: TemplateData }): Promise<PublishResult> {
  const db = createAdminClient();
  const { data, error } = await db.rpc("publish_project", {
    p_project_id: params.projectId,
    p_user_id: params.userId,
    p_slug: params.slug,
    p_data: params.data as unknown as never,
  });
  if (error) {
    const code = Object.keys(PUBLISH_ERRORS).find((k) => error.message.includes(k));
    if (!code) console.error("[publish]", error.message);
    // Pelanggaran unik (balapan klaim slug) → anggap slug terpakai.
    if (!code && error.code === "23505") return { ok: false, error: PUBLISH_ERRORS.slug_taken! };
    return { ok: false, error: code ? PUBLISH_ERRORS[code]! : "Gagal publish. Coba lagi." };
  }
  const row = data?.[0];
  if (!row) return { ok: false, error: "Gagal publish. Coba lagi." };
  return { ok: true, slug: row.slug, activeUntil: row.active_until, isLifetime: row.is_lifetime, firstPublish: row.first_publish };
}

/** Jeda aman: jangan hapus upload yang baru saja masuk (mungkin belum tersimpan ke draf). */
const ORPHAN_GRACE_MS = 15 * 60_000;

/**
 * Hapus gambar projek yang tidak dipakai lagi (setelah publish, draf = data tayang).
 * Gagal di sini tidak membatalkan publish; dicoba lagi pada publish berikutnya.
 */
export async function cleanupOrphanImages(projectId: string, def: TemplateDefinition, data: TemplateData): Promise<number> {
  const db = createAdminClient();
  const prefix = projectImagePrefix(projectId);
  const used = new Set(collectImageUrls(def, data).filter((u) => u.startsWith(prefix)).map((u) => `${projectId}/${u.slice(prefix.length)}`));
  const before = new Date(Date.now() - ORPHAN_GRACE_MS).toISOString();
  const { data: rows } = await db.from("project_images").select("id, path").eq("project_id", projectId).lt("created_at", before);
  const orphans = (rows ?? []).filter((r) => !used.has(r.path));
  if (!orphans.length) return 0;
  const { error } = await db.storage.from(PROJECT_IMAGES_BUCKET).remove(orphans.map((o) => o.path));
  if (error) {
    console.error("[cleanup] storage", error.message);
    return 0;
  }
  await db.from("project_images").delete().in("id", orphans.map((o) => o.id));
  return orphans.length;
}

/** Hapus rekaman suara yang tidak dipakai lagi; aturannya sama dengan gambar. */
export async function cleanupOrphanAudio(projectId: string, def: TemplateDefinition, data: TemplateData): Promise<number> {
  if (!def.schema.sections.some((s) => s.fields.some((f) => f.type === "audio" || (f.type === "list" && f.item.some((i) => i.type === "audio"))))) return 0;
  const db = createAdminClient();
  const prefix = projectAudioPrefix(projectId);
  const used = new Set(collectAudioUrls(def, data).filter((u) => u.startsWith(prefix)).map((u) => `${projectId}/${u.slice(prefix.length)}`));
  const before = new Date(Date.now() - ORPHAN_GRACE_MS).toISOString();
  const { data: rows } = await db.from("project_audio").select("id, path").eq("project_id", projectId).lt("created_at", before);
  const orphans = (rows ?? []).filter((r) => !used.has(r.path));
  if (!orphans.length) return 0;
  const { error } = await db.storage.from(PROJECT_AUDIO_BUCKET).remove(orphans.map((o) => o.path));
  if (error) {
    console.error("[cleanup] audio", error.message);
    return 0;
  }
  await db.from("project_audio").delete().in("id", orphans.map((o) => o.id));
  return orphans.length;
}
