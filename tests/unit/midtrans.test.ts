import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decideAction, generateOrderCode, midtransSignature, notificationSchema, parseGrossAmount, verifySignature } from "@/lib/midtrans-core";

const KEY = "SB-Mid-server-UJI-SAJA-bukan-kunci-asli";
const base = { order_id: "BKD-20261225-ABCDEFGH", status_code: "200", gross_amount: "48000.00" };
const signed = { ...base, signature_key: midtransSignature(base.order_id, base.status_code, base.gross_amount, KEY) };

describe("signature Midtrans", () => {
  it("sesuai rumus SHA512(order_id+status_code+gross_amount+ServerKey)", () => {
    const manual = createHash("sha512").update("BKD-20261225-ABCDEFGH20048000.00" + KEY).digest("hex");
    expect(signed.signature_key).toBe(manual);
  });
  it("valid untuk kunci yang benar", () => expect(verifySignature(signed, KEY)).toBe(true));
  it("tidak valid untuk kunci lain", () => expect(verifySignature(signed, KEY + "x")).toBe(false));
  it("tidak valid bila nominal diubah", () => expect(verifySignature({ ...signed, gross_amount: "1000.00" }, KEY)).toBe(false));
  it("tidak valid bila status_code diubah", () => expect(verifySignature({ ...signed, status_code: "201" }, KEY)).toBe(false));
  it("signature pendek/aneh tidak membuat error", () => expect(verifySignature({ ...signed, signature_key: "ab" }, KEY)).toBe(false));
});

describe("payload", () => {
  it("menolak signature bukan hex 128", () => {
    expect(notificationSchema.safeParse({ ...signed, signature_key: "zz", transaction_status: "settlement", transaction_id: "t" }).success).toBe(false);
  });
  it("menerima payload lengkap + field tambahan", () => {
    expect(notificationSchema.safeParse({ ...signed, transaction_status: "settlement", transaction_id: "t", va_numbers: [] }).success).toBe(true);
  });
});

describe("parseGrossAmount", () => {
  it.each([
    ["48000.00", 48000],
    ["1000", 1000],
    ["48000.50", null],
    ["-1", null],
    ["1e5", null],
    ["", null],
  ])("%s → %s", (input, expected) => expect(parseGrossAmount(input)).toBe(expected));
});

describe("decideAction", () => {
  it.each([
    ["settlement", undefined, "paid"],
    ["capture", "accept", "paid"],
    ["capture", "challenge", "pending"],
    ["capture", "deny", "failed"],
    ["pending", undefined, "pending"],
    ["expire", undefined, "expired"],
    ["cancel", undefined, "cancelled"],
    ["deny", undefined, "failed"],
    ["refund", undefined, "ignore"],
  ])("%s/%s → %s", (status, fraud, expected) => expect(decideAction(status, fraud)).toBe(expected));
});

describe("generateOrderCode", () => {
  it("format & tanggal WIB", () => {
    const code = generateOrderCode(new Date("2026-12-25T18:30:00Z")); // 01:30 WIB tgl 26
    expect(code).toMatch(/^BKD-20261226-[A-Z2-9]{8}$/);
  });
  it("unik", () => expect(new Set(Array.from({ length: 200 }, () => generateOrderCode())).size).toBe(200));
});
