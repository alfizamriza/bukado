"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { adminDbError, formBool, getAdminForAction, logAdmin, NOT_ADMIN, wibLocalToIso, type AdminActionState } from "@/lib/admin/server";
import { createClient } from "@/lib/supabase/server";

/* Paket, aturan custom & kode promo. Tulis lewat sesi admin (RLS admin kelola). */

const int = (min: number, max: number) => z.coerce.number().int().min(min).max(max);
const optInt = (min: number, max: number) =>
  z.string().trim().transform((v, ctx) => {
    if (!v) return null;
    const n = Number(v);
    if (!Number.isInteger(n) || n < min || n > max) ctx.addIssue({ code: "custom", message: `Angka harus ${min}–${max}.` });
    return n;
  });
const uuid = z.string().uuid();
const str = (fd: FormData, k: string) => (fd.get(k) as string | null) ?? "";

export async function savePackage(_: AdminActionState, fd: FormData): Promise<AdminActionState> {
  const admin = await getAdminForAction();
  if (!admin) return NOT_ADMIN;
  const isLifetime = formBool(fd, "is_lifetime");
  const parsed = z
    .object({
      code: z.string().trim().regex(/^[a-z0-9]{1,20}$/, "Kode: huruf kecil/angka, maks 20."),
      name: z.string().trim().min(2).max(40),
      duration_days: isLifetime ? z.literal("").transform(() => null) : int(1, 3650),
      discount_percent: int(0, 90),
      sort_order: int(-1000, 1000),
    })
    .safeParse({ code: str(fd, "code"), name: str(fd, "name"), duration_days: str(fd, "duration_days"), discount_percent: str(fd, "discount_percent") || 0, sort_order: str(fd, "sort_order") || 0 });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  const row = { ...parsed.data, is_lifetime: isLifetime, is_active: formBool(fd, "is_active") };
  const supabase = await createClient();
  const id = str(fd, "id");
  if (id) {
    if (!uuid.safeParse(id).success) return { ok: false, error: "Data tidak valid." };
    const { data, error } = await supabase.from("packages").update(row).eq("id", id).select("id").maybeSingle();
    if (error || !data) return { ok: false, error: adminDbError(error?.message) };
    await logAdmin(admin.id, "package.update", "packages", id, row);
  } else {
    const { data, error } = await supabase.from("packages").insert(row).select("id").single();
    if (error) return { ok: false, error: adminDbError(error.message) };
    await logAdmin(admin.id, "package.create", "packages", data.id, row);
  }
  refresh();
  return { ok: true, message: "Paket disimpan." };
}

export async function deletePackage(_: AdminActionState, fd: FormData): Promise<AdminActionState> {
  const admin = await getAdminForAction();
  if (!admin) return NOT_ADMIN;
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return { ok: false, error: "Data tidak valid." };
  // orders.package_id "on delete set null": riwayat order tetap menyimpan nama paket (snapshot).
  const { data, error } = await (await createClient()).from("packages").delete().eq("id", id.data).select("id").maybeSingle();
  if (error || !data) return { ok: false, error: adminDbError(error?.message) };
  await logAdmin(admin.id, "package.delete", "packages", id.data);
  refresh();
  return { ok: true, message: "Paket dihapus." };
}

export async function saveCustomRules(_: AdminActionState, fd: FormData): Promise<AdminActionState> {
  const admin = await getAdminForAction();
  if (!admin) return NOT_ADMIN;
  const parsed = z
    .object({ min_days: int(1, 3650), max_days: optInt(1, 3650), discount_percent: int(0, 90) })
    .safeParse({ min_days: str(fd, "min_days"), max_days: str(fd, "max_days"), discount_percent: str(fd, "discount_percent") || 0 });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  if (parsed.data.max_days !== null && parsed.data.max_days < parsed.data.min_days) return { ok: false, error: "Maksimal hari harus ≥ minimal hari." };
  const row = { id: true, ...parsed.data, is_active: formBool(fd, "is_active") };
  const { error } = await (await createClient()).from("custom_duration_rules").upsert(row);
  if (error) return { ok: false, error: adminDbError(error.message) };
  await logAdmin(admin.id, "custom_rules.update", "custom_duration_rules", "true", row);
  refresh();
  return { ok: true, message: "Aturan custom disimpan." };
}

export async function savePromo(_: AdminActionState, fd: FormData): Promise<AdminActionState> {
  const admin = await getAdminForAction();
  if (!admin) return NOT_ADMIN;
  const parsed = z
    .object({
      code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, "Kode: 3–30 huruf/angka/_/-."),
      type: z.enum(["percent", "fixed"]),
      value: int(1, 100_000_000),
      min_amount: int(0, 100_000_000),
      max_uses: optInt(1, 1_000_000),
      max_uses_per_user: int(1, 1000),
    })
    .safeParse({
      code: str(fd, "code"),
      type: str(fd, "type"),
      value: str(fd, "value"),
      min_amount: str(fd, "min_amount") || 0,
      max_uses: str(fd, "max_uses"),
      max_uses_per_user: str(fd, "max_uses_per_user") || 1,
    });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  if (parsed.data.type === "percent" && parsed.data.value > 100) return { ok: false, error: "Persen maksimal 100." };
  const validFrom = wibLocalToIso(fd.get("valid_from"));
  const validUntil = wibLocalToIso(fd.get("valid_until"));
  if (validFrom && validUntil && validUntil <= validFrom) return { ok: false, error: "Tanggal berakhir harus setelah tanggal mulai." };
  const row = { ...parsed.data, valid_from: validFrom, valid_until: validUntil, is_active: formBool(fd, "is_active") };
  const supabase = await createClient();
  const id = str(fd, "id");
  if (id) {
    if (!uuid.safeParse(id).success) return { ok: false, error: "Data tidak valid." };
    const { data, error } = await supabase.from("promo_codes").update(row).eq("id", id).select("id").maybeSingle();
    if (error || !data) return { ok: false, error: adminDbError(error?.message) };
    await logAdmin(admin.id, "promo.update", "promo_codes", id, row);
  } else {
    const { data, error } = await supabase.from("promo_codes").insert(row).select("id").single();
    if (error) return { ok: false, error: adminDbError(error.message) };
    await logAdmin(admin.id, "promo.create", "promo_codes", data.id, row);
  }
  refresh();
  return { ok: true, message: "Kode promo disimpan." };
}

export async function deletePromo(_: AdminActionState, fd: FormData): Promise<AdminActionState> {
  const admin = await getAdminForAction();
  if (!admin) return NOT_ADMIN;
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return { ok: false, error: "Data tidak valid." };
  const supabase = await createClient();
  // Promo yang pernah dipakai tidak dihapus (riwayat pemakaian ikut terhapus) → nonaktifkan saja.
  const { data, error } = await supabase.from("promo_codes").delete().eq("id", id.data).eq("used_count", 0).select("id").maybeSingle();
  if (error) return { ok: false, error: adminDbError(error.message) };
  if (!data) return { ok: false, error: "Promo yang sudah dipakai tidak bisa dihapus. Nonaktifkan saja." };
  await logAdmin(admin.id, "promo.delete", "promo_codes", id.data);
  refresh();
  return { ok: true, message: "Kode promo dihapus." };
}
