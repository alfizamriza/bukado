/** Jeda minimum antar-pengingat untuk pesanan yang sama, supaya pelanggan tidak dibanjiri email. */
export const REMINDER_COOLDOWN_HOURS = 3;
/** Nama aksi di log audit; juga dipakai untuk mengetahui kapan pengingat terakhir dikirim. */
export const REMINDER_ACTION = "order.remind";

/** Sisa waktu tunggu (ms) sebelum boleh mengirim lagi; 0 = boleh sekarang. */
export function reminderWaitMs(lastSentIso: string | null | undefined, nowMs: number): number {
  if (!lastSentIso) return 0;
  return Math.max(0, Date.parse(lastSentIso) + REMINDER_COOLDOWN_HOURS * 3600_000 - nowMs);
}
