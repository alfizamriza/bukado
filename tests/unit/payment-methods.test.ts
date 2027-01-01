import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const ORDER = "BKD-20270101-ABCDEFGH";
const state = {
  user: { id: "u1", email: "a@contoh.test", fullName: "Raka" } as { id: string; email: string; fullName: string } | null,
  order: null as Record<string, unknown> | null,
  filters: [] as [string, unknown][],
  updates: [] as Record<string, unknown>[],
  requests: [] as Record<string, unknown>[],
  result: { ok: true, tokenId: "t", paymentUrl: "https://doku.test/x", channels: [] } as Record<string, unknown>,
  updateError: null as { message: string } | null,
};

vi.mock("@/lib/auth", () => ({ getCurrentUser: async () => state.user }));
vi.mock("@/lib/origin", () => ({ getOrigin: async () => "https://contoh.test" }));
vi.mock("@/lib/payments/reconcile", () => ({ reconcileOrder: async () => false }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({}) }));
vi.mock("@/lib/payments/doku", () => ({
  createCheckoutPayment: async (req: Record<string, unknown>) => {
    state.requests.push(req);
    return state.result;
  },
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: (table: string) => {
      const q = {
        select: () => q,
        eq: (k: string, v: unknown) => {
          if (table === "orders") state.filters.push([k, v]);
          return q;
        },
        update: (v: Record<string, unknown>) => {
          state.updates.push(v);
          return { eq: async () => ({ error: "payment_method" in v ? state.updateError : null }) };
        },
        maybeSingle: async () => ({ data: table === "orders" ? state.order : table === "projects" ? { template_id: "t" } : { name: "Kolam Tenang" } }),
      };
      return q;
    },
  }),
}));

const kipay = { active: null as Record<string, unknown> | null, opened: [] as unknown[][], result: null as Record<string, unknown> | null };
const QR = { trxId: "QRIS-20270101-VG57V5", amount: 48215, uniqueCode: 215, image: "data:image/png;base64,x", expiresAt: "2027-01-01T00:15:00.000Z" };
vi.mock("@/lib/payments/kipay", () => ({
  activeQris: async () => kipay.active,
  openQris: async (...args: unknown[]) => {
    kipay.opened.push(args);
    return kipay.result;
  },
}));

import { chooseMethod } from "@/app/(app)/bayar/actions";
import { channelsOf, methodOptions } from "@/lib/payments/methods";

let seq = 0;
const nextCode = () => `BKD-20270101-AAAAAA${String(++seq).padStart(2, "0")}`;

beforeEach(() => {
  Object.assign(state, {
    user: { id: "u1", email: "a@contoh.test", fullName: "Raka" },
    order: { id: "o1", status: "pending", gross_amount: 48000, package_name: "30 Hari", expires_at: new Date(Date.now() + 2 * 3600_000).toISOString(), project_id: "p" },
    filters: [],
    updates: [],
    requests: [],
    result: { ok: true, tokenId: "t", paymentUrl: "https://doku.test/x", channels: [] },
    updateError: null,
  });
  Object.assign(kipay, { active: null, opened: [], result: { ok: true, qris: QR } });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("methodOptions", () => {
  it("jenis yang belum aktif terlihat tetapi tidak bisa dipilih", () => {
    const o = methodOptions(["EMONEY_DANA", "EMONEY_OVO", "VIRTUAL_ACCOUNT_BCA"], false);
    expect(o.map((x) => [x.id, x.available])).toEqual([["ewallet", true], ["bank", true]]);
    expect(o[0]!.hint).toBe("DANA, OVO");
  });
  it("nama bank dibatasi supaya ringkas", () => {
    expect(methodOptions(channelsOf("bank"), false).find((x) => x.id === "bank")!.hint).toBe("BCA, Mandiri, BRI, BNI, BSI, dan lainnya");
  });
  it("channel tidak diketahui: semua ditawarkan", () => {
    for (const v of [null, undefined, []]) expect(methodOptions(v, true).every((x) => x.available)).toBe(true);
  });
});

describe("QRIS KiPay di pilihan metode", () => {
  it("paling atas dan direkomendasikan; QRIS DOKU tidak pernah ditawarkan", () => {
    expect(methodOptions(["VIRTUAL_ACCOUNT_BCA"], true)[0]).toMatchObject({ id: "qris", available: true, recommended: true });
    for (const v of [null, ["QRIS", "EMONEY_DANA"]]) expect(methodOptions(v, false).some((x) => x.id === "qris")).toBe(false);
  });
  it("nominal dari DB, tanpa membuka form DOKU", async () => {
    const code = nextCode();
    expect(await chooseMethod(code, "qris")).toEqual({ ok: true, method: "qris", qris: QR });
    expect(kipay.opened).toEqual([[code, 48000]]);
    expect(state.requests).toEqual([]);
    expect(state.updates).toEqual([{ payment_method: "qris" }]);
  });
  it("QR yang masih berlaku dipakai lagi", async () => {
    kipay.active = QR;
    const code = nextCode();
    for (let i = 0; i < 12; i++) expect((await chooseMethod(code, "qris")).ok).toBe(true);
    expect(kipay.opened).toEqual([]);
  });
  it("KiPay gagal: pilihan lama tidak diganti", async () => {
    kipay.result = { ok: false, error: "QRIS belum bisa dibuka." };
    expect(await chooseMethod(nextCode(), "qris")).toEqual(kipay.result);
    expect(state.updates).toEqual([]);
  });
});

describe("chooseMethod", () => {
  it("memakai nominal dan batas waktu dari DB, hanya dengan channel pilihan", async () => {
    const code = nextCode();
    expect(await chooseMethod(code, "ewallet")).toEqual({ ok: true, method: "ewallet", paymentUrl: "https://doku.test/x" });
    expect(state.requests[0]).toMatchObject({ orderCode: code, grossAmount: 48000, channels: channelsOf("ewallet"), returnUrl: `https://contoh.test/api/bayar/kembali/${code}` });
    expect(state.requests[0]!.dueMinutes).toBeGreaterThanOrEqual(118);
    expect(state.requests[0]!.dueMinutes).toBeLessThanOrEqual(120);
    expect(state.filters).toContainEqual(["user_id", "u1"]);
    expect(state.updates).toEqual([{ snap_token: "t", snap_redirect_url: "https://doku.test/x" }, { payment_method: "ewallet" }]);
  });
  it("tetap jalan sebelum migrasi 15", async () => {
    state.updateError = { message: "column does not exist" };
    expect((await chooseMethod(nextCode(), "bank")).ok).toBe(true);
  });
  it("menolak tamu, pilihan asing, dan pesanan yang bukan miliknya", async () => {
    expect((await chooseMethod(ORDER, "ngawur")).ok).toBe(false);
    expect((await chooseMethod("x", "qris")).ok).toBe(false);
    state.order = null;
    expect((await chooseMethod(nextCode(), "qris")).ok).toBe(false);
    state.user = null;
    expect((await chooseMethod(nextCode(), "qris")).ok).toBe(false);
    expect(state.requests).toEqual([]);
  });
  it("menolak pesanan lunas atau lewat batas", async () => {
    state.order!.status = "paid";
    expect((await chooseMethod(nextCode(), "qris")).ok).toBe(false);
    Object.assign(state.order!, { status: "pending", expires_at: new Date(Date.now() - 1000).toISOString() });
    expect((await chooseMethod(nextCode(), "qris")).ok).toBe(false);
    expect(state.requests).toEqual([]);
  });
  it("DOKU menolak: form lama tidak diganti", async () => {
    state.result = { ok: false, error: "Metode ini belum tersedia. Pilih metode lain." };
    expect(await chooseMethod(nextCode(), "bank")).toEqual(state.result);
    expect(state.updates).toEqual([]);
  });
  it("membatasi ganti metode berulang", async () => {
    const code = nextCode();
    for (let i = 0; i < 10; i++) expect((await chooseMethod(code, "qris")).ok).toBe(true);
    expect((await chooseMethod(code, "qris")).ok).toBe(false);
  });
});
