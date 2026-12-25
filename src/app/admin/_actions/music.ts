"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { adminDbError, formBool, getAdminForAction, logAdmin, NOT_ADMIN, type AdminActionState } from "@/lib/admin/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function updateMusic(_: AdminActionState, fd: FormData): Promise<AdminActionState> {
  const admin = await getAdminForAction();
  if (!admin) return NOT_ADMIN;
  const parsed = z
    .object({
      id: z.string().uuid(),
      title: z.string().trim().min(1).max(80),
      artist: z.string().trim().max(80).transform((v) => v || null),
      sort_order: z.coerce.number().int().min(-1000).max(1000),
    })
    .safeParse({ id: fd.get("id"), title: fd.get("title"), artist: fd.get("artist") ?? "", sort_order: fd.get("sort_order") || 0 });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  const { id, ...rest } = parsed.data;
  const row = { ...rest, is_active: formBool(fd, "is_active") };
  const { data, error } = await (await createClient()).from("music_tracks").update(row).eq("id", id).select("id").maybeSingle();
  if (error || !data) return { ok: false, error: adminDbError(error?.message) };
  await logAdmin(admin.id, "music.update", "music_tracks", id, row);
  refresh();
  return { ok: true, message: "Musik disimpan." };
}

export async function deleteMusic(_: AdminActionState, fd: FormData): Promise<AdminActionState> {
  const admin = await getAdminForAction();
  if (!admin) return NOT_ADMIN;
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) return { ok: false, error: "Data tidak valid." };
  const { data, error } = await (await createClient()).from("music_tracks").delete().eq("id", id.data).select("id, file_path").maybeSingle();
  if (error || !data) return { ok: false, error: adminDbError(error?.message) };
  // Projek yang memakai lagu ini akan tayang tanpa musik (URL tidak lagi ditemukan di daftar).
  await createAdminClient().storage.from("music").remove([data.file_path]);
  await logAdmin(admin.id, "music.delete", "music_tracks", id.data, { file_path: data.file_path });
  refresh();
  return { ok: true, message: "Musik dihapus." };
}
