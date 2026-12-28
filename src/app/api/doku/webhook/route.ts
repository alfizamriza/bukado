import { PaymentConfigError } from "@/lib/env.server";
import { handleDokuNotification } from "@/lib/payments/webhook";

/**
 * Notifikasi HTTP DOKU (Notification URL di DOKU Back Office:
 * https://<domain>/api/doku/webhook). Jalur utama penanda order lunas — lihat
 * handleDokuNotification. Cadangannya (reconcileOrder) memakai Check Status API.
 * Body dibaca mentah karena Digest signature dihitung dari byte aslinya.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  if (rawBody.length > 64_000) return Response.json({ ok: false, message: "Payload terlalu besar" }, { status: 413 });

  try {
    const result = await handleDokuNotification({
      clientId: request.headers.get("client-id"),
      requestId: request.headers.get("request-id"),
      timestamp: request.headers.get("request-timestamp"),
      signature: request.headers.get("signature"),
      rawBody,
    });
    return Response.json(result.body, { status: result.status });
  } catch (err) {
    if (err instanceof PaymentConfigError) {
      console.error("[webhook]", err.message);
      return Response.json({ ok: false, message: "Pembayaran belum dikonfigurasi" }, { status: 503 });
    }
    console.error("[webhook] error tak terduga", err);
    return Response.json({ ok: false, message: "Kesalahan server" }, { status: 500 });
  }
}
