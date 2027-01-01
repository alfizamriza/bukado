import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const TRX = "SBX-20270101-VG57V5";
const ORDER = "BKD-20270101-ABCDEFGH";
const SECRET = "whsec_uji_saja_bukan_rahasia_asli";
const db = {
  role: "admin" as string,
  user: { id: "u1", role: "admin" } as { id: string; role: string } | null,
  order: null as Record<string, unknown> | null,
  rpc: [] as Record<string, unknown>[],
  logs: [] as Record<string, unknown>[],
};

vi.mock("@/lib/auth", () => ({ getCurrentUser: async () => db.user }));
const client = () => ({
  from: (table: string) => {
    const q = {
      select: () => q,
      eq: () => q,
      maybeSingle: async () => ({ data: table === "orders" ? db.order : { role: db.role }, error: null }),
      upsert: async (v: Record<string, unknown>) => {
        db.logs.push(v);
        return { error: null };
      },
    };
    return q;
  },
  rpc: async (_: string, args: Record<string, unknown>) => {
    db.rpc.push(args);
    return { error: null };
  },
});
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => client() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => client() }));

import { checkKipay, createKipayQr, simulateKipay } from "@/app/(app)/bayar/kipay-actions";
import { POST } from "@/app/api/kipay/webhook/route";
import { settleKipay } from "@/lib/payments/kipay";

const trx = (over: Record<string, unknown> = {}) => ({ trx_id: TRX, mode: "sandbox", requested_amount: 36000, unique_code: 215, amount: 36215, status: "paid", provider: "gopay", note: ORDER, qr_payload: "00020101", ...over });
const fetchMock = vi.fn();
const answer = (body: unknown, status = 200) => fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));

const webhook = (payload: unknown, opts: { secret?: string; at?: number } = {}) => {
  const rawBody = JSON.stringify(payload);
  const timestamp = new Date(opts.at ?? Date.now()).toISOString();
  const signature = `sha256=${createHmac("sha256", opts.secret ?? SECRET).update(`${timestamp}.d1.${rawBody}`).digest("hex")}`;
  return POST(new Request("https://contoh.test/api/kipay/webhook", { method: "POST", body: rawBody, headers: { "x-webhook-timestamp": timestamp, "x-webhook-delivery": "d1", "x-webhook-signature": signature } }));
};
const paidEvent = { event: "transaction.paid", transaction: { trx_id: TRX } };

beforeEach(() => {
  Object.assign(db, { role: "admin", user: { id: "u1", role: "admin" }, rpc: [], logs: [] });
  db.order = { order_code: ORDER, user_id: "u1", gross_amount: 36000, status: "pending", expires_at: new Date(Date.now() + 3600_000).toISOString() };
  vi.stubEnv("KIPAY_API_KEY", "apg_kunci_uji_saja_1234");
  vi.stubEnv("KIPAY_WEBHOOK_SECRET", SECRET);
  vi.stubGlobal("fetch", fetchMock.mockReset());
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("settleKipay", () => {
  it("melunasi pesanan admin yang nominalnya cocok", async () => {
    answer(trx());
    expect((await settleKipay(TRX)).status).toBe("paid");
    expect(db.rpc).toEqual([{ p_order_code: ORDER, p_transaction_id: TRX, p_payment_type: "KIPAY_SANDBOX" }]);
  });
  it("menolak pesanan pelanggan biasa", async () => {
    db.role = "user";
    answer(trx());
    expect((await settleKipay(TRX)).status).toBe("ignored");
    expect(db.rpc).toEqual([]);
  });
  it.each([
    ["production", { mode: "production" }],
    ["awalan production", { trx_id: "QRIS-20270101-VG57V5" }],
    ["nominal beda", { requested_amount: 1000, amount: 1215 }],
    ["belum dibayar", { status: "pending" }],
    ["kedaluwarsa", { status: "expired" }],
    ["transaksi lain", { trx_id: "SBX-20270101-ZZZZZZ" }],
  ])("tidak melunasi: %s", async (_, over) => {
    answer(trx(over));
    expect((await settleKipay(TRX)).status).not.toBe("paid");
    expect(db.rpc).toEqual([]);
  });
});

describe("webhook KiPay", () => {
  it("signature benar: dibaca ulang dari KiPay lalu dilunasi", async () => {
    answer(trx());
    expect((await webhook(paidEvent)).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(db.rpc).toHaveLength(1);
  });
  it("payload mengaku lunas tetapi KiPay bilang pending: minta kirim ulang", async () => {
    answer(trx({ status: "pending" }));
    expect((await webhook(paidEvent)).status).toBe(500);
    expect(db.rpc).toEqual([]);
  });
  it("menolak secret salah dan waktu lama", async () => {
    expect((await webhook(paidEvent, { secret: "whsec_salah_salah_salah" })).status).toBe(401);
    expect((await webhook(paidEvent, { at: Date.now() - 6 * 60_000 })).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("tes koneksi dan transaksi production diakui tanpa diproses", async () => {
    expect((await webhook({ event: "webhook.test" })).status).toBe(200);
    expect((await webhook({ event: "transaction.paid", transaction: { trx_id: "QRIS-20270101-VG57V5" } })).status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("belum dikonfigurasi: 503", async () => {
    vi.stubEnv("KIPAY_WEBHOOK_SECRET", "");
    expect((await webhook(paidEvent)).status).toBe(503);
  });
});

describe("aksi halaman bayar", () => {
  it("nominal diambil dari pesanan dan QR dikirim sebagai gambar", async () => {
    answer(trx({ status: "pending" }), 201);
    const res = await createKipayQr(ORDER);
    expect(res).toMatchObject({ ok: true, trxId: TRX, amount: 36215 });
    expect(res.ok && res.qr.startsWith("data:image/svg+xml;base64,")).toBe(true);
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toEqual({ amount: 36000, note: ORDER });
  });
  it("non-admin dan tamu ditolak sebelum menghubungi KiPay", async () => {
    for (const user of [null, { id: "u2", role: "user" }]) {
      db.user = user;
      for (const r of [await createKipayQr(ORDER), await simulateKipay(ORDER, TRX), await checkKipay(ORDER, TRX)]) expect(r.ok).toBe(false);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("transaksi milik pesanan lain tidak bisa disimulasikan", async () => {
    answer(trx({ note: "BKD-20270101-LAINLAIN" }));
    expect((await simulateKipay(ORDER, TRX)).ok).toBe(false);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
  it("API key tidak ikut tercatat di log", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockRejectedValue(new Error("gagal apg_kunci_uji_saja_1234"));
    expect((await createKipayQr(ORDER)).ok).toBe(false);
    expect(JSON.stringify(log.mock.calls)).not.toContain("apg_kunci");
  });
});
