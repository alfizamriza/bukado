import { MidtransConfigError } from "@/lib/env.server";
import { handleMidtransNotification } from "@/lib/payments/webhook";

/**
 * Notifikasi pembayaran Midtrans (Payment Notification URL).
 * Jalur utama penanda order lunas — lihat handleMidtransNotification. Cadangannya
 * (reconcileOrder) memakai fungsi verifikasi yang sama dengan data dari Status API Midtrans.
 */
export async function POST(request: Request) {
  const text = await request.text();
  if (text.length > 64_000) return Response.json({ ok: false, message: "Payload terlalu besar" }, { status: 413 });

  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return Response.json({ ok: false, message: "JSON tidak valid" }, { status: 400 });
  }

  try {
    const result = await handleMidtransNotification(payload);
    return Response.json(result.body, { status: result.status });
  } catch (err) {
    if (err instanceof MidtransConfigError) {
      console.error("[webhook]", err.message);
      return Response.json({ ok: false, message: "Pembayaran belum dikonfigurasi" }, { status: 503 });
    }
    console.error("[webhook] error tak terduga", err);
    return Response.json({ ok: false, message: "Kesalahan server" }, { status: 500 });
  }
}
