import { createHash, createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/*
 * Logika DOKU yang murni (tanpa jaringan/DB) — diuji unit.
 * Referensi (non-SNAP):
 *   https://developers.doku.com/get-started-with-doku-api/signature-component/non-snap/signature-component-from-request-header
 *   https://developers.doku.com/get-started-with-doku-api/notification/best-practice
 */

/** base64(SHA-256(body)) — dihitung dari byte body persis seperti dikirim/diterima. */
export function dokuDigest(body: string): string {
  return createHash("sha256").update(body, "utf8").digest("base64");
}

type SignParts = { clientId: string; requestId: string; timestamp: string; target: string };

/**
 * Komponen signature, satu "Nama:nilai" per baris (LF), tanpa baris kosong di akhir.
 * Digest hanya untuk request ber-body (POST/notifikasi); GET tidak memakainya.
 */
export function stringToSign(p: SignParts & { digest?: string }): string {
  const lines = [`Client-Id:${p.clientId}`, `Request-Id:${p.requestId}`, `Request-Timestamp:${p.timestamp}`, `Request-Target:${p.target}`];
  if (p.digest !== undefined) lines.push(`Digest:${p.digest}`);
  return lines.join("\n");
}

/** Header Signature: "HMACSHA256=" + base64(HMAC-SHA256(Secret Key, string-to-sign)). */
export function dokuSignature(p: SignParts & { body?: string }, secretKey: string): string {
  const digest = p.body === undefined ? undefined : dokuDigest(p.body);
  return "HMACSHA256=" + createHmac("sha256", secretKey).update(stringToSign({ ...p, digest })).digest("base64");
}

/**
 * Verifikasi notifikasi HTTP DOKU. Request-Target = path Notification URL kita;
 * Digest dihitung dari body mentah. Perbandingan waktu-konstan.
 */
export function verifyDokuSignature(n: SignParts & { signature: string; rawBody: string }, secretKey: string): boolean {
  if (!n.signature.startsWith("HMACSHA256=")) return false;
  const expected = Buffer.from(dokuSignature({ ...n, body: n.rawBody }, secretKey));
  const given = Buffer.from(n.signature);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Body notifikasi / cek status DOKU. DOKU bisa menambah field kapan saja,
 * jadi skema longgar; body lengkap disimpan mentah untuk audit.
 */
export const notificationSchema = z
  .object({
    order: z.object({ invoice_number: z.string().min(1).max(64), amount: z.union([z.number(), z.string().max(32)]) }).loose(),
    transaction: z
      .object({
        status: z.string().min(1).max(32),
        date: z.string().max(40).optional(),
        original_request_id: z.string().max(128).optional(),
      })
      .loose(),
    service: z.object({ id: z.string().max(64) }).loose().optional(),
    channel: z.object({ id: z.string().max(64) }).loose().optional(),
  })
  .loose();

export type DokuNotification = z.infer<typeof notificationSchema>;

/** 48000 / "48000" / "48000.00" → 48000. Menolak format aneh dan pecahan rupiah. */
export function parseDokuAmount(value: number | string): number | null {
  const text = typeof value === "number" ? String(value) : value;
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(text)) return null;
  const n = Number(text);
  return Number.isInteger(n) ? n : null;
}

export type NotificationAction = "paid" | "pending" | "expired" | "ignore";

/**
 * Status transaksi DOKU → aksi order. Lunas HANYA untuk SUCCESS.
 * FAILED diabaikan sesuai panduan DOKU Checkout (pelanggan masih bisa
 * mencoba metode lain di halaman yang sama); order kedaluwarsa lewat
 * EXPIRED/TIMEOUT atau batas waktu expires_at. Refund/void ditangani admin.
 */
export function decideDokuAction(status: string): NotificationAction {
  switch (status.toUpperCase()) {
    case "SUCCESS":
      return "paid";
    case "PENDING":
    case "REDIRECT":
      return "pending";
    case "EXPIRED":
    case "TIMEOUT":
      return "expired";
    default:
      return "ignore";
  }
}

/** Waktu DOKU ISO8601 UTC ("2026-12-28T03:24:23Z") → ISO, atau null bila format tak dikenal. */
export function dokuTimeToIso(value: string | undefined): string | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

/** Request-Timestamp DOKU: ISO8601 UTC tanpa milidetik, mis. 2026-12-28T01:51:00Z. */
export function dokuTimestamp(now = new Date()): string {
  return now.toISOString().replace(/\.\d{3}Z$/, "Z");
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // tanpa 0/O/1/I

/** Kode order unik (= invoice_number DOKU), mis. BKD-20261225-7K3QX9MZ (tanggal WIB). */
export function generateOrderCode(now = new Date()): string {
  const wib = new Date(now.getTime() + 7 * 3600_000).toISOString().slice(0, 10).replace(/-/g, "");
  let suffix = "";
  for (let i = 0; i < 8; i++) suffix += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `BKD-${wib}-${suffix}`;
}
