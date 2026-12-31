import "server-only";
import nodemailer from "nodemailer";
import { brand } from "@brand";
import { smtpEnv } from "@/lib/env.server";
import type { EmailContent } from "./layout";

/** Kirim satu email lewat SMTP (Gmail, Brevo, Resend, dll. — lihat docs/panduan-email.md). */
export async function sendEmail(to: { name: string; address: string }, content: EmailContent): Promise<{ ok: true } | { ok: false; error: string; rejected?: true }> {
  const env = smtpEnv();
  if (!env) return { ok: false, error: "Email belum dikonfigurasi (SMTP_HOST, SMTP_USER, SMTP_PASS)." };
  const transport = nodemailer.createTransport({
    host: env.host,
    port: env.port,
    secure: env.port === 465,
    requireTLS: env.port !== 465,
    auth: { user: env.user, pass: env.pass },
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 12_000,
  });
  try {
    await transport.sendMail({ from: { name: brand.name, address: env.from }, to, ...content });
    return { ok: true };
  } catch (err) {
    const code = (err as { code?: string }).code;
    console.error("[email] gagal mengirim", code, err instanceof Error ? err.message : err);
    if (code === "EAUTH") return { ok: false, error: "Login SMTP ditolak. Periksa SMTP_USER dan SMTP_PASS." };
    if (code === "EENVELOPE") return { ok: false, error: "Alamat email ditolak oleh server email.", rejected: true };
    return { ok: false, error: "Email gagal dikirim. Coba lagi sebentar lagi." };
  } finally {
    transport.close();
  }
}
