"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { adminDbError, formBool, getAdminForAction, NOT_ADMIN, type AdminActionState } from "@/lib/admin/server";
import { createAdminClient } from "@/lib/supabase/admin";

const uuid = z.string().uuid();

/** Nonaktifkan / aktifkan link. Fungsi DB mengecek admin lagi & mencatat audit. */
export async function setProjectDisabled(_: AdminActionState, fd: FormData): Promise<AdminActionState> {
  const admin = await getAdminForAction();
  if (!admin) return NOT_ADMIN;
  const parsed = z
    .object({ projectId: uuid, disabled: z.enum(["1", "0"]), reason: z.string().trim().max(300).optional() })
    .safeParse({ projectId: fd.get("projectId"), disabled: fd.get("disabled"), reason: (fd.get("reason") as string | null) || undefined });
  if (!parsed.success) return { ok: false, error: "Data tidak valid." };
  const disabled = parsed.data.disabled === "1";
  const { error } = await createAdminClient().rpc("admin_set_project_disabled", {
    p_admin_id: admin.id,
    p_project_id: parsed.data.projectId,
    p_disabled: disabled,
    p_reason: parsed.data.reason ?? null,
  });
  if (error) return { ok: false, error: adminDbError(error.message) };
  refresh();
  return { ok: true, message: disabled ? "Link dinonaktifkan." : "Link diaktifkan lagi." };
}

/** Perpanjang manual tanpa pembayaran (kompensasi/hadiah). Tercatat di log audit. */
export async function extendProject(_: AdminActionState, fd: FormData): Promise<AdminActionState> {
  const admin = await getAdminForAction();
  if (!admin) return NOT_ADMIN;
  const lifetime = formBool(fd, "lifetime");
  const parsed = z
    .object({
      projectId: uuid,
      days: lifetime ? z.null() : z.coerce.number().int().min(1).max(3650),
      note: z.string().trim().min(3).max(200),
    })
    .safeParse({ projectId: fd.get("projectId"), days: lifetime ? null : fd.get("days"), note: fd.get("note") });
  if (!parsed.success) return { ok: false, error: lifetime ? "Catatan wajib diisi (min. 3 karakter)." : "Isi hari (1–3650) dan catatan (min. 3 karakter)." };
  const { error } = await createAdminClient().rpc("admin_extend_project", {
    p_admin_id: admin.id,
    p_project_id: parsed.data.projectId,
    p_days: parsed.data.days,
    p_lifetime: lifetime,
    p_note: parsed.data.note,
  });
  if (error) return { ok: false, error: adminDbError(error.message) };
  refresh();
  return { ok: true, message: lifetime ? "Projek dijadikan Selamanya." : `Ditambah ${parsed.data.days} hari.` };
}
