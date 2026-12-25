import { z } from "zod";

/**
 * Variabel lingkungan publik (boleh sampai ke browser).
 * Nilai dibaca eksplisit satu per satu agar Next.js bisa menginline-nya.
 */
const publicSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url({ message: "NEXT_PUBLIC_SUPABASE_URL wajib berupa URL" }),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY wajib diisi"),
  NEXT_PUBLIC_SITE_URL: z.url().optional().or(z.literal("")),
});

export type PublicEnv = z.infer<typeof publicSchema>;

let cached: PublicEnv | undefined;

export function publicEnv(): PublicEnv {
  if (cached) return cached;
  const parsed = publicSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  });
  if (!parsed.success) {
    throw new Error(
      `Konfigurasi .env.local belum lengkap:\n${parsed.error.issues.map((i) => `- ${i.message}`).join("\n")}\nLihat .env.example dan docs/panduan-supabase.md.`,
    );
  }
  cached = parsed.data;
  return cached;
}
