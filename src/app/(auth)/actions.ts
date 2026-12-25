"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { authErrorMessage } from "@/lib/auth-messages";
import { getOrigin } from "@/lib/origin";
import { safeNextPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";

export type FormState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
};

const email = z.email({ message: "Format email tidak valid." }).max(254).transform((v) => v.trim().toLowerCase());
const password = z
  .string()
  .min(8, "Kata sandi minimal 8 karakter.")
  .max(72, "Kata sandi maksimal 72 karakter.");

function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

function str(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

// ---------------------------------------------------------------------
// Masuk dengan email + kata sandi
// ---------------------------------------------------------------------
const signInSchema = z.object({ email, password: z.string().min(1, "Kata sandi wajib diisi.") });

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: str(formData, "email") };
  const parsed = signInSchema.safeParse({ email: values.email, password: str(formData, "password") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: authErrorMessage(error.message), values };

  redirect(safeNextPath(str(formData, "next")));
}

// ---------------------------------------------------------------------
// Daftar akun baru
// ---------------------------------------------------------------------
const signUpSchema = z
  .object({
    fullName: z.string().trim().min(2, "Nama minimal 2 karakter.").max(120, "Nama terlalu panjang."),
    email,
    password,
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Konfirmasi kata sandi tidak sama." });

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { fullName: str(formData, "fullName"), email: str(formData, "email") };
  const parsed = signUpSchema.safeParse({
    ...values,
    password: str(formData, "password"),
    confirm: str(formData, "confirm"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const origin = await getOrigin();
  const next = safeNextPath(str(formData, "next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) return { error: authErrorMessage(error.message), values };

  // Konfirmasi email nonaktif di Supabase → sesi langsung ada.
  if (data.session) redirect(next);

  return {
    success: `Hampir selesai! Kami mengirim link konfirmasi ke ${parsed.data.email}. Buka email itu untuk mengaktifkan akun.`,
  };
}

// ---------------------------------------------------------------------
// Masuk dengan Google (OAuth)
// ---------------------------------------------------------------------
export async function signInWithGoogle(formData: FormData): Promise<void> {
  const origin = await getOrigin();
  const next = safeNextPath(str(formData, "next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    redirect(`/masuk?error=${encodeURIComponent("google")}&next=${encodeURIComponent(next)}`);
  }
  redirect(data.url);
}

// ---------------------------------------------------------------------
// Lupa kata sandi
// ---------------------------------------------------------------------
export async function forgotPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { email: str(formData, "email") };
  const parsed = z.object({ email }).safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const origin = await getOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/confirm?next=${encodeURIComponent("/atur-sandi")}`,
  });
  // Batas percobaan tetap diberitahukan; selain itu pesan sama untuk email
  // terdaftar maupun tidak (mencegah pengecekan email terdaftar).
  if (error && /rate limit|security purposes/i.test(error.message)) {
    return { error: authErrorMessage(error.message), values };
  }
  return { success: "Kalau email itu terdaftar, link untuk mengatur ulang kata sandi sudah kami kirim." };
}

// ---------------------------------------------------------------------
// Atur kata sandi baru (setelah membuka link reset)
// ---------------------------------------------------------------------
const newPasswordSchema = z
  .object({ password, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Konfirmasi kata sandi tidak sama." });

export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = newPasswordSchema.safeParse({ password: str(formData, "password"), confirm: str(formData, "confirm") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { error: "Link sudah kedaluwarsa. Minta link reset baru." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: authErrorMessage(error.message) };

  redirect("/dashboard?sandi=diperbarui");
}

// ---------------------------------------------------------------------
// Keluar
// ---------------------------------------------------------------------
export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
