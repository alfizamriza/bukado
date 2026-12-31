import type { ProjectAccess } from "./access";

/*
 * Masa simpan foto (murni). Aturan sebenarnya ada di database
 * (migrasi 20261231000014): retention_days per projek dan per pesanan.
 */

/** Masa simpan foto untuk pembelian baru. Samakan dengan default retention_days di migrasi. */
export const MEDIA_RETENTION_DAYS = 7;
/** Jarak minimum antara email peringatan dan penghapusan. Samakan dengan project_purge_at. */
export const PURGE_NOTICE_DAYS = 3;

const DAY_MS = 86_400_000;

/** Tanggal hapus bila email peringatan dikirim sekarang. */
export function purgeDateAfterNotice(purgeAtIso: string, nowMs: number): string {
  return new Date(Math.max(Date.parse(purgeAtIso), nowMs + PURGE_NOTICE_DAYS * DAY_MS)).toISOString();
}

export type PhotoStatus = { kind: "scheduled" | "purged"; at: string } | { kind: "reupload" } | null;

/** Info foto untuk pemilik. `needsPublish` = pernah publish tetapi data tayangnya kosong. */
export function photoStatus(
  access: ProjectAccess,
  p: { retention_days: number; purge_notice_at: string | null; media_purged_at: string | null },
  needsPublish: boolean,
): PhotoStatus {
  if (access.state === "expired") {
    const ended = Date.parse(access.activeUntil);
    if (p.media_purged_at && Date.parse(p.media_purged_at) > ended) return { kind: "purged", at: p.media_purged_at };
    const byRetention = ended + p.retention_days * DAY_MS;
    const byNotice = p.purge_notice_at ? Date.parse(p.purge_notice_at) + PURGE_NOTICE_DAYS * DAY_MS : 0;
    return { kind: "scheduled", at: new Date(Math.max(byRetention, byNotice)).toISOString() };
  }
  const running = access.state === "active" || access.state === "lifetime";
  return running && p.media_purged_at && needsPublish ? { kind: "reupload" } : null;
}
