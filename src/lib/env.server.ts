import "server-only";
import { z } from "zod";

/** Variabel rahasia — hanya boleh dibaca di server. */
const serverSchema = z.object({
  SUPABASE_SECRET_KEY: z.string().min(1, "SUPABASE_SECRET_KEY wajib diisi"),
});

export type ServerEnv = z.infer<typeof serverSchema>;

export function serverEnv(): ServerEnv {
  const parsed = serverSchema.safeParse({
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  });
  if (!parsed.success) {
    throw new Error(
      `Konfigurasi rahasia di .env.local belum lengkap:\n${parsed.error.issues.map((i) => `- ${i.message}`).join("\n")}`,
    );
  }
  return parsed.data;
}

/** Konfigurasi Midtrans — hanya server. Client key (publik) dibaca terpisah. */
const midtransSchema = z.object({
  MIDTRANS_SERVER_KEY: z.string().min(10, "MIDTRANS_SERVER_KEY wajib diisi (Midtrans Dashboard › Settings › Access Keys)"),
  NEXT_PUBLIC_MIDTRANS_CLIENT_KEY: z.string().min(10, "NEXT_PUBLIC_MIDTRANS_CLIENT_KEY wajib diisi"),
  /**
   * Signature Secret Key (Midtrans Dashboard › Access Keys). Dashboard versi baru
   * menandatangani notifikasi dengan kunci ini; kosong = pakai Server Key (akun lama).
   */
  MIDTRANS_SIGNATURE_KEY: z.string().min(10).optional(),
  MIDTRANS_IS_PRODUCTION: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
});

export type MidtransEnv = z.infer<typeof midtransSchema>;

export function midtransEnv(): MidtransEnv {
  const parsed = midtransSchema.safeParse({
    MIDTRANS_SERVER_KEY: process.env.MIDTRANS_SERVER_KEY,
    NEXT_PUBLIC_MIDTRANS_CLIENT_KEY: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY,
    MIDTRANS_SIGNATURE_KEY: process.env.MIDTRANS_SIGNATURE_KEY || undefined,
    MIDTRANS_IS_PRODUCTION: process.env.MIDTRANS_IS_PRODUCTION || undefined,
  });
  if (!parsed.success) {
    throw new MidtransConfigError(parsed.error.issues.map((i) => i.message).join("; "));
  }
  return parsed.data;
}

/** Dilempar bila kunci Midtrans belum diisi — UI menampilkan pesan ramah. */
export class MidtransConfigError extends Error {
  constructor(message: string) {
    super(`Konfigurasi Midtrans belum lengkap: ${message}`);
    this.name = "MidtransConfigError";
  }
}

export function isMidtransConfigured(): boolean {
  try {
    midtransEnv();
    return true;
  } catch {
    return false;
  }
}

/**
 * Spotify Web API (opsional) — hanya untuk fitur cari lagu di editor & admin.
 * Client Credentials flow: tanpa login pengguna, kunci tetap di server.
 */
export function spotifyEnv(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}
