/*
 * Status hak akses projek (murni, aman dipakai di klien & server).
 * Aturan sama dengan fungsi SQL public.project_editable (migrasi 0005).
 */

const DAY_MS = 86_400_000;

export type ProjectAccessInput = {
  is_lifetime: boolean;
  active_until: string | null;
  pending_days: number;
  publish_deadline: string | null;
  first_published_at: string | null;
  disabled_at: string | null;
};

export type ProjectAccess =
  /** Belum ada pembayaran lunas. */
  | { state: "unpaid" }
  /** Diblokir admin. */
  | { state: "disabled" }
  /** Sudah dibayar, masa aktif belum berjalan (menunggu publish pertama). */
  | { state: "ready"; pendingDays: number; startsBy: string | null }
  /** Masa aktif berjalan. `autoStarted` = mulai otomatis karena lewat 30 hari tanpa publish. */
  | { state: "active"; activeUntil: string; autoStarted: boolean }
  | { state: "lifetime" }
  | { state: "expired"; activeUntil: string };

export function projectAccess(p: ProjectAccessInput, nowMs: number = Date.now()): ProjectAccess {
  if (p.disabled_at) return { state: "disabled" };
  if (p.is_lifetime) return { state: "lifetime" };

  if (p.active_until) {
    return Date.parse(p.active_until) > nowMs
      ? { state: "active", activeUntil: p.active_until, autoStarted: false }
      : { state: "expired", activeUntil: p.active_until };
  }

  if (p.pending_days > 0) {
    const deadline = p.publish_deadline ? Date.parse(p.publish_deadline) : null;
    if (deadline === null || deadline > nowMs) {
      return { state: "ready", pendingDays: p.pending_days, startsBy: p.publish_deadline };
    }
    // Lewat batas publish: masa aktif dianggap mulai di deadline.
    const until = new Date(deadline + p.pending_days * DAY_MS).toISOString();
    return deadline + p.pending_days * DAY_MS > nowMs
      ? { state: "active", activeUntil: until, autoStarted: true }
      : { state: "expired", activeUntil: until };
  }

  return { state: "unpaid" };
}

/** Isi projek boleh diubah (editor, upload gambar). */
export function canEdit(access: ProjectAccess): boolean {
  return access.state === "ready" || access.state === "active" || access.state === "lifetime";
}
