import "server-only";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import type { Json } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";

/** Hasil standar Server Action admin (dipakai bersama useActionState). */
export type AdminActionState = { ok: true; message: string } | { ok: false; error: string } | null;

/**
 * Cek admin untuk Server Action. Layout /admin TIDAK melindungi Server Action,
 * jadi setiap aksi wajib memanggil ini. Role dibaca dari database per request.
 */
export async function getAdminForAction(): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  return user?.role === "admin" ? user : null;
}

export const NOT_ADMIN: AdminActionState = { ok: false, error: "Akses ditolak." };

/** Catat aksi admin. Gagal mencatat tidak membatalkan aksi, tapi dilaporkan ke log server. */
export async function logAdmin(adminId: string, action: string, targetTable: string, targetId: string | null, payload: Record<string, unknown> = {}) {
  const { error } = await createAdminClient()
    .from("admin_audit_logs")
    .insert({ admin_id: adminId, action, target_table: targetTable, target_id: targetId, payload: payload as Json });
  if (error) console.error("[admin] gagal mencatat audit", action, error.message);
}

/** Pesan untuk kode error dari fungsi admin di database. */
export function adminDbError(message: string | undefined): string {
  if (!message) return "Terjadi kesalahan. Coba lagi.";
  if (message.includes("not_admin")) return "Akses ditolak.";
  if (message.includes("not_found")) return "Data tidak ditemukan.";
  if (message.includes("reason_required")) return "Alasan wajib diisi (min. 3 karakter).";
  if (message.includes("days_invalid")) return "Jumlah hari harus 1–3650.";
  if (message.includes("already_lifetime")) return "Projek ini sudah Selamanya.";
  if (message.includes("duplicate key") || message.includes("23505")) return "Kode/slug sudah dipakai.";
  if (message.includes("violates foreign key") || message.includes("23503")) return "Data masih dipakai, tidak bisa dihapus. Sembunyikan/nonaktifkan saja.";
  if (message.includes("violates check constraint")) return "Nilai tidak valid.";
  return "Terjadi kesalahan. Coba lagi.";
}

export { formBool, isoToWibLocal, wibLocalToIso } from "./form";

/** Email user (dari auth.users) untuk daftar admin. Maks. 100 id per panggilan. */
export async function emailsFor(ids: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids)].slice(0, 100);
  const db = createAdminClient();
  const rows = await Promise.all(unique.map(async (id) => [id, (await db.auth.admin.getUserById(id)).data.user?.email ?? "—"] as const));
  return new Map(rows);
}
