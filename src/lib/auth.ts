import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/supabase/database.types";

/** Data user yang aman dikirim ke UI (tanpa token/sesi mentah). */
export type CurrentUser = {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  role: UserRole;
};

/**
 * Data Access Layer: satu-satunya tempat membaca sesi.
 * `getUser()` memverifikasi token ke server Supabase (bukan sekadar membaca cookie),
 * lalu role dibaca dari tabel profiles (RLS: user hanya bisa membaca miliknya).
 * Dibungkus React `cache` agar hanya sekali per request.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url, role")
    .eq("id", data.user.id)
    .maybeSingle();

  const meta = data.user.user_metadata ?? {};
  return {
    id: data.user.id,
    email: data.user.email ?? null,
    fullName: profile?.full_name ?? (meta.full_name as string | undefined) ?? (meta.name as string | undefined) ?? null,
    avatarUrl: profile?.avatar_url ?? (meta.avatar_url as string | undefined) ?? null,
    // Profil tidak ditemukan → role paling rendah.
    role: profile?.role ?? "user",
  };
});

/** Wajib login; bila belum, arahkan ke /masuk lalu kembali ke `nextPath`. */
export async function requireUser(nextPath: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/masuk?next=${encodeURIComponent(nextPath)}`);
  return user;
}

/**
 * Wajib admin. Role dicek di server dari database, bukan dari UI/klaim klien.
 * Non-admin mendapat 404 agar keberadaan halaman admin tidak terungkap.
 */
export async function requireAdmin(nextPath = "/admin"): Promise<CurrentUser> {
  const user = await requireUser(nextPath);
  if (user.role !== "admin") notFound();
  return user;
}
