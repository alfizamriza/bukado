import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Bucket PRIVAT tanda tangan penerima (template Janji Tahun Baru). */
export const JANJI_BUCKET = "janji-signatures";
export const JANJI_TEMPLATE_KEY = "janji-tahun-baru";
/** Template undangan: penerima hanya mengirim tanda tangan, tanpa harapan. */
export const INVITE_TEMPLATE_KEY = "misi-si-jaring";
/** Maksimal kiriman per jenis per projek. */
export const MAX_JANJI_PER_KIND = 10;
export const MAX_SIGNATURE_BYTES = 1024 * 1024;
export const MAX_WISH_CHARS = 500;
const SIGNED_URL_SECONDS = 600;

export type JanjiKind = "signature" | "wish";
/** Jenis kiriman yang diterima sebuah template; kosong = template tidak menerima kiriman. */
export const acceptedKinds = (componentKey: string | undefined): JanjiKind[] =>
  componentKey === JANJI_TEMPLATE_KEY ? ["signature", "wish"] : componentKey === INVITE_TEMPLATE_KEY ? ["signature"] : [];

export type JanjiResponse = { id: string; kind: JanjiKind; text: string | null; url: string | null; createdAt: string };

/** Daftar tanda tangan & harapan satu projek (+ signed URL). Panggil HANYA setelah kepemilikan diverifikasi. */
export async function listJanjiResponses(projectId: string): Promise<JanjiResponse[]> {
  const db = createAdminClient();
  const { data: rows, error } = await db
    .from("janji_responses")
    .select("id, kind, text, path, created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });
  if (error || !rows?.length) return [];
  const paths = rows.flatMap((r) => (r.path ? [r.path] : []));
  const { data: signed } = paths.length
    ? await db.storage.from(JANJI_BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS, { download: "tanda-tangan.png" })
    : { data: [] as { signedUrl: string }[] };
  const urlByPath = new Map(paths.map((p, i) => [p, signed?.[i]?.signedUrl ?? null]));
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind as JanjiKind,
    text: r.text,
    url: r.path ? (urlByPath.get(r.path) ?? null) : null,
    createdAt: r.created_at,
  }));
}

/** Hapus satu kiriman (file + baris). Panggil HANYA setelah kepemilikan diverifikasi. */
export async function deleteJanjiResponse(projectId: string, responseId: string): Promise<void> {
  const db = createAdminClient();
  const { data: row } = await db.from("janji_responses").select("id, path").eq("id", responseId).eq("project_id", projectId).maybeSingle();
  if (!row) return;
  if (row.path) await db.storage.from(JANJI_BUCKET).remove([row.path]);
  await db.from("janji_responses").delete().eq("id", row.id);
}
