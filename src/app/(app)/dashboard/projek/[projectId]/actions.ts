"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { deleteBoothStrip } from "@/lib/booth/server";
import { deleteJanjiResponse } from "@/lib/janji/server";
import { UUID_RE } from "@/lib/projects/server";
import { contrastRatio, qrConfigSchema } from "@/lib/qr";
import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type SaveQrResult = { ok: true } | { ok: false; error: string };

/** Simpan desain QR. Sesi user: RLS membatasi ke projek miliknya yang masih aktif. */
export async function saveQrConfig(input: { projectId: string; config: unknown }): Promise<SaveQrResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  if (!UUID_RE.test(input.projectId)) return { ok: false, error: "Projek tidak valid." };
  const parsed = qrConfigSchema.safeParse(input.config);
  if (!parsed.success) return { ok: false, error: "Desain QR tidak valid." };
  if (contrastRatio(parsed.data.fg, parsed.data.bg) < 3) return { ok: false, error: "Warna QR dan latar terlalu mirip; QR bisa sulit dipindai." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .update({ qr_config: parsed.data as unknown as Json })
    .eq("id", input.projectId)
    .select("id")
    .maybeSingle();
  if (error || !data) return { ok: false, error: "Gagal menyimpan desain QR." };
  return { ok: true };
}

export type RemoveStripResult = { ok: true } | { ok: false; error: string };

/** Hapus strip photobooth. Kepemilikan dicek lewat RLS (user hanya bisa membaca projeknya sendiri). */
export async function removeBoothStrip(input: { projectId: string; stripId: string }): Promise<RemoveStripResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  if (!UUID_RE.test(input.projectId) || !UUID_RE.test(input.stripId)) return { ok: false, error: "Data tidak valid." };
  const supabase = await createClient();
  const { data: own } = await supabase.from("projects").select("id, user_id").eq("id", input.projectId).maybeSingle();
  if (!own || own.user_id !== user.id) return { ok: false, error: "Projek tidak ditemukan." };
  await deleteBoothStrip(input.projectId, input.stripId);
  revalidatePath(`/dashboard/projek/${input.projectId}`);
  return { ok: true };
}

/** Hapus tanda tangan/harapan kiriman penerima. Kepemilikan dicek lewat RLS seperti strip photobooth. */
export async function removeJanjiResponse(input: { projectId: string; responseId: string }): Promise<RemoveStripResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  if (!UUID_RE.test(input.projectId) || !UUID_RE.test(input.responseId)) return { ok: false, error: "Data tidak valid." };
  const supabase = await createClient();
  const { data: own } = await supabase.from("projects").select("id, user_id").eq("id", input.projectId).maybeSingle();
  if (!own || own.user_id !== user.id) return { ok: false, error: "Projek tidak ditemukan." };
  await deleteJanjiResponse(input.projectId, input.responseId);
  revalidatePath(`/dashboard/projek/${input.projectId}`);
  return { ok: true };
}
