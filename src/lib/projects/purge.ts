import "server-only";
import { brand } from "@brand";
import { photoNoticeEmail } from "@/lib/email/photo-notice";
import { sendEmail } from "@/lib/email/send";
import { smtpEnv } from "@/lib/env.server";
import { formatDateWib } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import type { MediaPurgeRow } from "@/lib/supabase/database.types";
import { purgeDateAfterNotice } from "./retention";

/*
 * Tugas harian: beri tahu pemilik, lalu hapus foto projek yang masa simpannya lewat.
 * Syarat hapus diperiksa ulang di database (claim_media_purge) dengan projek terkunci.
 */

/** Berhenti memulai pekerjaan baru setelah ini; sisanya dilanjutkan besok. */
const BUDGET_MS = 40_000;
const FILES_PER_CALL = 100;

const BUCKET_TABLE = {
  "project-images": "project_images",
  "booth-strips": "booth_strips",
  "janji-signatures": "janji_responses",
  "project-audio": "project_audio",
} as const;

export type PurgeReport = { mode: "catat" | "hapus"; berakhir: number; siapDihapus: number; email: number; projek: number; file: number; gagal: number };

type Db = ReturnType<typeof createAdminClient>;

/** Boleh dihapus sekarang. Bila email aktif, pemilik harus sudah diberi tahu dulu. */
export function isPurgeDue(row: MediaPurgeRow, nowMs: number, emailOn: boolean): boolean {
  return !row.awaiting_payment && Date.parse(row.purge_at) <= nowMs && (!emailOn || row.notice_at !== null);
}

export async function runMediaPurge(enabled: boolean, nowMs: number = Date.now()): Promise<PurgeReport> {
  const db = createAdminClient();
  const { data, error } = await db.rpc("list_media_purge", { p_limit: 1000 });
  if (error) throw new Error(`list_media_purge: ${error.message}`);
  const rows = data ?? [];
  const emailOn = smtpEnv() !== null;
  const due = rows.filter((r) => isPurgeDue(r, nowMs, emailOn));
  const report: PurgeReport = { mode: enabled ? "hapus" : "catat", berakhir: rows.length, siapDihapus: due.length, email: 0, projek: 0, file: 0, gagal: 0 };
  if (!enabled) return report;

  const started = Date.now();
  const hasTime = () => Date.now() - started < BUDGET_MS;

  for (const row of due) {
    if (!hasTime()) break;
    const { data: claimed, error: claimError } = await db.rpc("claim_media_purge", { p_project_id: row.project_id });
    if (claimError) {
      console.error("[foto] gagal melepas", row.project_id, claimError.message);
      report.gagal++;
    } else if (claimed) report.projek++;
  }

  while (hasTime()) {
    const removed = await removePurgedFiles(db);
    if (removed === null) report.gagal++;
    else report.file += removed;
    if (removed === null || removed < FILES_PER_CALL) break;
  }

  if (emailOn) {
    for (const row of rows) {
      if (!hasTime()) break;
      if (row.notice_at || row.awaiting_payment) continue;
      const sent = await notifyOwner(db, row);
      if (sent === "sent") report.email++;
      if (sent === "failed") {
        // Biasanya SMTP salah atau kuota habis: jangan coba sisanya, ulangi besok.
        report.gagal++;
        break;
      }
    }
  }
  return report;
}

/** Buang satu kelompok file. null = gagal; barisnya tetap ada dan dicoba lagi besok. */
async function removePurgedFiles(db: Db): Promise<number | null> {
  const { data: files, error } = await db.rpc("list_purged_files", { p_limit: FILES_PER_CALL });
  if (error) {
    console.error("[foto] list_purged_files", error.message);
    return null;
  }
  for (const [bucket, table] of Object.entries(BUCKET_TABLE)) {
    const mine = (files ?? []).filter((f) => f.bucket === bucket);
    if (!mine.length) continue;
    const { error: storageError } = await db.storage.from(bucket).remove(mine.map((f) => f.path));
    // Baris dihapus hanya setelah filenya hilang, supaya tidak ada file tanpa jejak.
    const { error: rowError } = storageError ? { error: storageError } : await db.from(table).delete().in("id", mine.map((f) => f.id));
    if (rowError) {
      console.error("[foto] gagal menghapus file", bucket, rowError.message);
      return null;
    }
  }
  return files?.length ?? 0;
}

async function notifyOwner(db: Db, row: MediaPurgeRow): Promise<"sent" | "skipped" | "failed"> {
  // Tandai dulu: dua tugas yang berjalan bersamaan tidak mengirim email dobel.
  const now = Date.now();
  const { data: marked, error } = await db
    .from("projects")
    .update({ purge_notice_at: new Date(now).toISOString() })
    .eq("id", row.project_id)
    .is("purge_notice_at", null)
    .select("id");
  if (error) return "failed";
  if (!marked.length) return "skipped";

  const [account, profile, template] = await Promise.all([
    db.auth.admin.getUserById(row.user_id),
    db.from("profiles").select("full_name").eq("id", row.user_id).maybeSingle(),
    db.from("templates").select("name").eq("id", row.template_id).maybeSingle(),
  ]);
  const undo = () => db.from("projects").update({ purge_notice_at: null }).eq("id", row.project_id);
  if (account.error) {
    await undo();
    return "failed";
  }
  const address = account.data.user?.email;
  if (!address) return "skipped";
  const name = profile.data?.full_name ?? null;
  const sent = await sendEmail(
    { name: name ?? "", address },
    photoNoticeEmail({
      customerName: name,
      projectTitle: row.title,
      templateName: template.data?.name ?? "Kado digital",
      expiredLabel: formatDateWib(row.expired_at),
      purgeLabel: formatDateWib(purgeDateAfterNotice(row.purge_at, now)),
      projectId: row.project_id,
      siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || `https://${brand.domain}`).replace(/\/+$/, ""),
    }),
  );
  if (sent.ok) return "sent";
  // Alamat ditolak permanen: tetap dianggap sudah diberi tahu.
  if (sent.rejected) return "skipped";
  await undo();
  return "failed";
}
