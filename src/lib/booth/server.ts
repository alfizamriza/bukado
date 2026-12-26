import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Bucket PRIVAT strip photobooth (berisi wajah penerima). */
export const BOOTH_BUCKET = "booth-strips";
export const BOOTH_TEMPLATE_KEY = "photobooth-ultah";
export const MAX_STRIPS = 10;
export const MAX_STRIP_BYTES = 6 * 1024 * 1024;
const SIGNED_URL_SECONDS = 600;

export type BoothStrip = { id: string; url: string; createdAt: string };

/** Daftar strip satu projek + signed URL. Panggil HANYA setelah kepemilikan diverifikasi. */
export async function listBoothStrips(projectId: string): Promise<BoothStrip[]> {
  const db = createAdminClient();
  const { data: rows, error } = await db
    .from("booth_strips")
    .select("id, path, created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });
  if (error || !rows?.length) return [];
  const { data: signed } = await db.storage.from(BOOTH_BUCKET).createSignedUrls(
    rows.map((r) => r.path),
    SIGNED_URL_SECONDS,
    // Header attachment: atribut `download` diabaikan browser untuk URL lintas domain. <img> tetap menampilkan.
    { download: "strip-photobooth.jpg" },
  );
  return rows.flatMap((r, i) => {
    const url = signed?.[i]?.signedUrl;
    return url ? [{ id: r.id, url, createdAt: r.created_at }] : [];
  });
}

/** Hapus satu strip (file + baris). Panggil HANYA setelah kepemilikan diverifikasi. */
export async function deleteBoothStrip(projectId: string, stripId: string): Promise<void> {
  const db = createAdminClient();
  const { data: row } = await db.from("booth_strips").select("id, path").eq("id", stripId).eq("project_id", projectId).maybeSingle();
  if (!row) return;
  await db.storage.from(BOOTH_BUCKET).remove([row.path]);
  await db.from("booth_strips").delete().eq("id", row.id);
}
