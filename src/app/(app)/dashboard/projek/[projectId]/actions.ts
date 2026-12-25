"use server";

import { getCurrentUser } from "@/lib/auth";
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
