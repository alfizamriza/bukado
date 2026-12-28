import { z } from "zod";

/** Tabel admin yang urutannya bisa diatur dengan seret (kolom `sort_order`). */
export const SORTABLE_TABLES = ["categories", "packages", "templates", "music_tracks"] as const;
export type SortableTable = (typeof SORTABLE_TABLES)[number];

export const reorderSchema = z.object({
  table: z.enum(SORTABLE_TABLES),
  ids: z
    .array(z.string().uuid())
    .min(1)
    .max(500)
    .refine((ids) => new Set(ids).size === ids.length, "ID ganda"),
});

/** Salinan `items` dengan elemen di `from` dipindah ke posisi `to`. Indeks tidak valid → salinan tanpa perubahan. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  if (from === to || from < 0 || to < 0 || from >= next.length || to >= next.length) return next;
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}
