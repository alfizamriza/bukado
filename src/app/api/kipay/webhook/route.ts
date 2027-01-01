import { kipayEnv } from "@/lib/env.server";
import { settleKipay } from "@/lib/payments/kipay";
import { isKipayTrxId, verifyKipaySignature } from "@/lib/payments/kipay-core";

const reply = (status: number, message: string) => Response.json({ ok: status < 300, message }, { status });

/**
 * Webhook KiPay (https://<domain>/api/kipay/webhook).
 * Isi payload hanya dipakai untuk mengambil nomor transaksi; status dan nominalnya
 * dibaca ulang dari KiPay (settleKipay). 5xx membuat KiPay mengirim ulang.
 */
export async function POST(request: Request) {
  const env = kipayEnv();
  const secret = env?.webhookSecret;
  if (!env || !secret) return reply(503, "Webhook KiPay belum dikonfigurasi");

  const rawBody = await request.text();
  if (rawBody.length > 64_000) return reply(413, "Payload terlalu besar");
  const headers = {
    timestamp: request.headers.get("x-webhook-timestamp"),
    deliveryId: request.headers.get("x-webhook-delivery"),
    signature: request.headers.get("x-webhook-signature"),
  };
  if (!verifyKipaySignature(headers, rawBody, secret)) return reply(401, "Signature tidak valid");

  let payload: { event?: unknown; transaction?: { trx_id?: unknown } | null } | null;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return reply(400, "JSON tidak valid");
  }

  // webhook.test, expired, dan cancelled cukup diakui: batas waktu pesanan diatur sendiri.
  if (payload?.event !== "transaction.paid") return reply(200, "OK");
  const trxId = payload.transaction?.trx_id;
  if (typeof trxId !== "string" || !isKipayTrxId(trxId, env.production)) return reply(200, "Mode transaksi berbeda, diabaikan");

  const result = await settleKipay(trxId);
  return reply(result.status === "error" || result.status === "pending" ? 500 : 200, result.message);
}
