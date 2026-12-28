"use server";

import { refresh } from "next/cache";
import { adminDbError, getAdminForAction, logAdmin, NOT_ADMIN, type AdminActionState } from "@/lib/admin/server";
import { reorderSchema } from "@/lib/admin/reorder";
import { createClient } from "@/lib/supabase/server";

/**
 * Simpan urutan hasil seret di halaman admin: `ids` urut dari atas ke bawah
 * menjadi sort_order 1, 2, 3, …. Tabel dibatasi daftar putih; tulis lewat
 * sesi admin (RLS admin kelola), role dicek ulang di server.
 */
export async function reorderItems(input: { table: string; ids: string[] }): Promise<AdminActionState> {
  const admin = await getAdminForAction();
  if (!admin) return NOT_ADMIN;
  const parsed = reorderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Urutan tidak valid. Muat ulang halaman." };
  const { table, ids } = parsed.data;

  const supabase = await createClient();
  const results = await Promise.all(
    ids.map((id, i) => supabase.from(table).update({ sort_order: i + 1 }).eq("id", id).select("id").maybeSingle()),
  );
  const failed = results.find((r) => r.error || !r.data);
  if (failed) {
    refresh();
    return { ok: false, error: adminDbError(failed.error?.message) };
  }

  await logAdmin(admin.id, `${table}.reorder`, table, null, { ids });
  refresh();
  return { ok: true, message: "Urutan disimpan." };
}
