import "server-only";
import { SPOTIFY_TRACK_ID } from "@/lib/spotify";
import { createPublicClient, storagePublicUrl } from "@/lib/supabase/public";

export type DemoMusic = { musicUrl: string | null; spotify: string | null };

/**
 * Musik untuk halaman demo sebuah template, sesuai pilihan admin:
 *   1. Spotify (templates.demo_spotify) → player embed,
 *   2. lagu pustaka (templates.demo_music_id) → MP3 dari Storage,
 *   3. selain itu → musik bawaan orisinal di public/audio/demo/<kunci>.mp3.
 * Bila kolom belum ada / query gagal, tetap jatuh ke musik bawaan.
 */
export async function getDemoMusic(templateId: string, componentKey: string): Promise<DemoMusic> {
  const fallback: DemoMusic = { musicUrl: `/audio/demo/${componentKey}.mp3`, spotify: null };
  const db = createPublicClient();
  const { data: t, error } = await db.from("templates").select("demo_music_id, demo_spotify").eq("id", templateId).maybeSingle();
  if (error || !t) return fallback;
  if (t.demo_spotify && SPOTIFY_TRACK_ID.test(t.demo_spotify)) return { musicUrl: null, spotify: t.demo_spotify };
  if (t.demo_music_id) {
    const { data: track } = await db.from("music_tracks").select("file_path").eq("id", t.demo_music_id).eq("is_active", true).maybeSingle();
    if (track) return { musicUrl: storagePublicUrl("music", track.file_path), spotify: null };
  }
  return fallback;
}
