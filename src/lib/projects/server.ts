import "server-only";
import { publicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { normalizeTemplateData } from "@/templates/editor-model";
import { getTemplateDefinition } from "@/templates/registry";
import type { TemplateData, TemplateDefinition } from "@/templates/types";
import { canEdit, projectAccess, type ProjectAccess } from "./access";

export const PROJECT_IMAGES_BUCKET = "project-images";
/** Batas jumlah gambar yang pernah diunggah per projek. */
export const MAX_IMAGES_PER_PROJECT = 40;

/** Rekaman suara (WAV mono, lihat src/lib/audio/wav.ts). */
export const PROJECT_AUDIO_BUCKET = "project-audio";
/** Batas jumlah rekaman yang tersimpan per projek. */
export const MAX_AUDIO_PER_PROJECT = 10;

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Prefix URL publik gambar milik satu projek. Field gambar hanya boleh berisi URL ini. */
export function projectImagePrefix(projectId: string): string {
  const base = publicEnv().NEXT_PUBLIC_SUPABASE_URL.replace(/\/+$/, "");
  return `${base}/storage/v1/object/public/${PROJECT_IMAGES_BUCKET}/${projectId}/`;
}

/** Prefix URL publik rekaman suara milik satu projek. */
export function projectAudioPrefix(projectId: string): string {
  const base = publicEnv().NEXT_PUBLIC_SUPABASE_URL.replace(/\/+$/, "");
  return `${base}/storage/v1/object/public/${PROJECT_AUDIO_BUCKET}/${projectId}/`;
}

export type EditorProject = {
  id: string;
  title: string;
  slug: string | null;
  lastPublishedAt: string | null;
  updatedAt: string;
  access: ProjectAccess;
  editable: boolean;
  template: { name: string; slug: string; componentKey: string };
  def: TemplateDefinition;
  data: TemplateData;
  /** Data yang sedang tayang (null = belum pernah publish). */
  publishedData: TemplateData | null;
};

/**
 * Projek milik user yang sedang login (RLS: hanya miliknya). null bila tidak
 * ada / bukan miliknya / template tidak dikenal.
 */
export async function loadOwnProject(projectId: string): Promise<EditorProject | null> {
  if (!UUID_RE.test(projectId)) return null;
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("projects")
    .select("id, title, slug, template_id, draft_data, published_data, last_published_at, updated_at, is_lifetime, active_until, pending_days, publish_deadline, first_published_at, disabled_at")
    .eq("id", projectId)
    .maybeSingle();
  if (!p) return null;

  const { data: t } = await supabase.from("templates").select("name, slug, component_key").eq("id", p.template_id).maybeSingle();
  const def = t ? getTemplateDefinition(t.component_key) : undefined;
  if (!t || !def) return null;

  const access = projectAccess(p);
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    lastPublishedAt: p.last_published_at,
    updatedAt: p.updated_at,
    access,
    editable: canEdit(access),
    template: { name: t.name, slug: t.slug, componentKey: t.component_key },
    def,
    data: normalizeTemplateData(def, p.draft_data),
    publishedData: p.published_data ? normalizeTemplateData(def, p.published_data) : null,
  };
}

export type MusicOption = { id: string; title: string; artist: string | null; url: string };

/** Daftar musik aktif (RLS: publik baca yang aktif). */
export async function listMusic(): Promise<MusicOption[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("music_tracks").select("id, title, artist, file_path").order("sort_order").order("title");
  const base = publicEnv().NEXT_PUBLIC_SUPABASE_URL.replace(/\/+$/, "");
  return (data ?? []).map((m) => ({
    id: m.id,
    title: m.title,
    artist: m.artist,
    url: `${base}/storage/v1/object/public/music/${m.file_path.split("/").map(encodeURIComponent).join("/")}`,
  }));
}
