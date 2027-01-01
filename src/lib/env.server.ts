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

/** Konfigurasi DOKU Checkout — hanya server (tidak ada kunci publik). */
const dokuSchema = z.object({
  DOKU_CLIENT_ID: z.string().min(5, "DOKU_CLIENT_ID wajib diisi (DOKU Back Office › Integration › API Keys)"),
  DOKU_SECRET_KEY: z.string().min(10, "DOKU_SECRET_KEY wajib diisi (DOKU Back Office › Integration › API Keys)"),
  DOKU_IS_PRODUCTION: z.enum(["true", "false"]).default("false").transform((v) => v === "true"),
});

export type DokuEnv = z.infer<typeof dokuSchema>;

export function dokuEnv(): DokuEnv {
  const parsed = dokuSchema.safeParse({
    DOKU_CLIENT_ID: process.env.DOKU_CLIENT_ID?.trim(),
    DOKU_SECRET_KEY: process.env.DOKU_SECRET_KEY?.trim(),
    DOKU_IS_PRODUCTION: process.env.DOKU_IS_PRODUCTION || undefined,
  });
  if (!parsed.success) {
    throw new PaymentConfigError(parsed.error.issues.map((i) => i.message).join("; "));
  }
  return parsed.data;
}

/** Dilempar bila kunci DOKU belum diisi — UI menampilkan pesan ramah. */
export class PaymentConfigError extends Error {
  constructor(message: string) {
    super(`Konfigurasi DOKU belum lengkap: ${message}`);
    this.name = "PaymentConfigError";
  }
}

export function isPaymentConfigured(): boolean {
  try {
    dokuEnv();
    return true;
  } catch {
    return false;
  }
}

export type KipayEnv = { apiKey: string; webhookSecret: string | null; production: boolean };

/**
 * QRIS KiPay (opsional). null = fitur mati.
 * production=false: hanya panel uji admin. production=true: QRIS untuk pelanggan.
 * webhookSecret kosong = webhook ditolak, tetapi "Cek status" tetap bisa dipakai.
 */
export function kipayEnv(): KipayEnv | null {
  const apiKey = process.env.KIPAY_API_KEY?.trim() ?? "";
  const secret = process.env.KIPAY_WEBHOOK_SECRET?.trim() ?? "";
  // Kunci dipakai di dalam URL, jadi hanya karakter aman yang diterima.
  if (!/^[A-Za-z0-9_-]{16,128}$/.test(apiKey)) return null;
  return { apiKey, webhookSecret: secret.length >= 16 ? secret : null, production: process.env.KIPAY_IS_PRODUCTION?.trim() === "true" };
}

/**
 * QRIS boleh ditawarkan ke pelanggan. Webhook secret wajib: tanpa webhook, pelanggan
 * yang menutup halaman setelah membayar tidak akan tercatat lunas.
 */
export function isKipayQrisReady(): boolean {
  const env = kipayEnv();
  return Boolean(env?.production && env.webhookSecret);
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

/**
 * Penghapusan foto terjadwal. secret kosong = endpoint cron ditolak.
 * enabled=false (bawaan) = hanya mencatat, tidak ada yang dihapus atau dikirimi email.
 */
export function photoPurgeEnv(): { secret: string | null; enabled: boolean } {
  const secret = process.env.CRON_SECRET?.trim() ?? "";
  return { secret: secret.length >= 16 ? secret : null, enabled: process.env.PHOTO_PURGE_ENABLED?.trim() === "true" };
}

export type SmtpEnv = { host: string; port: number; user: string; pass: string; from: string };

/** SMTP untuk email ke pelanggan (opsional). null = fitur email dinonaktifkan. */
export function smtpEnv(): SmtpEnv | null {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const port = Number(process.env.SMTP_PORT?.trim() || 465);
  const from = process.env.EMAIL_FROM?.trim() || user;
  if (!host || !user || !pass || !from?.includes("@") || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  return { host, port, user, pass, from };
}
