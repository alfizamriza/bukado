/*
 * Antrean toast (tanpa React). Panggil `toast("Tersimpan")` dari mana saja di klien;
 * tampilannya ada di src/components/ui/Toaster.tsx (dipasang di root layout).
 */

export type ToastTone = "success" | "error" | "info";
export type ToastItem = { id: number; message: string; tone: ToastTone; leaving: boolean };

const MAX_VISIBLE = 3;
const LEAVE_MS = 220;
const DURATION: Record<ToastTone, number> = { success: 3500, info: 4500, error: 7000 };

let items: readonly ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();

function commit(next: readonly ToastItem[]) {
  items = next;
  for (const listener of listeners) listener();
}

function arm(item: ToastItem) {
  clearTimeout(timers.get(item.id));
  timers.set(
    item.id,
    setTimeout(() => dismissToast(item.id), DURATION[item.tone]),
  );
}

/** Tampilkan pesan singkat. Pesan yang sama tidak ditumpuk; waktunya diperpanjang. */
export function toast(message: string, tone: ToastTone = "success"): void {
  const same = items.find((t) => !t.leaving && t.message === message && t.tone === tone);
  if (same) return arm(same);
  const item: ToastItem = { id: nextId++, message, tone, leaving: false };
  const visible = items.filter((t) => !t.leaving);
  const overflow = visible.slice(0, Math.max(0, visible.length + 1 - MAX_VISIBLE));
  commit([...items, item]);
  arm(item);
  for (const old of overflow) dismissToast(old.id);
}

export function dismissToast(id: number): void {
  // Yang sudah menutup dibiarkan: timer-nya kini bertugas membuangnya dari daftar.
  if (!items.some((t) => t.id === id && !t.leaving)) return;
  clearTimeout(timers.get(id));
  commit(items.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
  // Beri waktu untuk animasi keluar.
  timers.set(
    id,
    setTimeout(() => {
      timers.delete(id);
      commit(items.filter((t) => t.id !== id));
    }, LEAVE_MS),
  );
}

/** Tahan toast selama mouse di atasnya, supaya sempat dibaca. */
export function holdToasts(): void {
  for (const t of items) if (!t.leaving) clearTimeout(timers.get(t.id));
}
export function resumeToasts(): void {
  for (const t of items) if (!t.leaving) arm(t);
}

export function subscribeToasts(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const getToasts = () => items;
