import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const calls: [string, unknown, unknown][] = [];

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: (table: string) => {
      const q = {
        select: () => q,
        upsert: () => q,
        update: (v: unknown) => {
          if (table === "orders") calls.push(["update", v, null]);
          return q;
        },
        eq: (k: string, v: unknown) => {
          if (table === "orders") calls.push(["eq", k, v]);
          return q;
        },
        lte: (k: string, v: unknown) => {
          calls.push(["lte", k, v]);
          return q;
        },
        maybeSingle: async () => ({ data: table === "orders" ? { id: "o1", order_code: "BKD-20270101-ABCDEFGH", gross_amount: 48000, status: "pending" } : { id: 1 }, error: null }),
        then: (ok: (v: { error: null }) => unknown) => Promise.resolve({ error: null }).then(ok),
      };
      return q;
    },
  }),
}));

import { processDokuPayment } from "@/lib/payments/webhook";

beforeEach(() => {
  calls.length = 0;
});

describe("percobaan bayar kedaluwarsa", () => {
  it("hanya menutup pesanan pending yang batas waktunya sendiri sudah lewat", async () => {
    const res = await processDokuPayment(
      { order: { invoice_number: "BKD-20270101-ABCDEFGH", amount: 48000 }, transaction: { status: "EXPIRED" }, channel: { id: "EMONEY_OVO" } },
      "uji",
    );
    expect(res.status).toBe(200);
    expect(calls).toContainEqual(["eq", "status", "pending"]);
    const limit = calls.find(([op]) => op === "lte");
    expect(limit?.[1]).toBe("expires_at");
    expect(Math.abs(Date.parse(limit?.[2] as string) - Date.now() - 60_000)).toBeLessThan(5_000);
  });
});
