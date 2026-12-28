import { createHash, createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  decideDokuAction,
  dokuDigest,
  dokuSignature,
  generateOrderCode,
  notificationSchema,
  parseDokuAmount,
  stringToSign,
  verifyDokuSignature,
} from "@/lib/payments/doku-core";

const SECRET = "SK-UJI-SAJA-bukan-kunci-asli";
const CLIENT = "BRN-0000-0000000000000";
const body = JSON.stringify({ order: { invoice_number: "BKD-20261228-ABCDEFGH", amount: 48000 }, transaction: { status: "SUCCESS" } });
const headers = { clientId: CLIENT, requestId: "cc682442-6c22-493e-8121-b9ef6b3fa728", timestamp: "2026-12-28T01:51:00Z" };

describe("signature DOKU (non-SNAP)", () => {
  it("digest = base64(SHA-256(body mentah))", () => {
    expect(dokuDigest(body)).toBe(createHash("sha256").update(body).digest("base64"));
  });

  it("string-to-sign: komponen per baris, urutan baku, tanpa baris kosong di akhir", () => {
    const s = stringToSign({ ...headers, target: "/checkout/v1/payment", digest: "DIGEST" });
    expect(s).toBe(
      `Client-Id:${CLIENT}\nRequest-Id:${headers.requestId}\nRequest-Timestamp:${headers.timestamp}\nRequest-Target:/checkout/v1/payment\nDigest:DIGEST`,
    );
  });

  it("GET tanpa baris Digest", () => {
    const s = stringToSign({ ...headers, target: "/orders/v1/status/BKD-20261228-ABCDEFGH" });
    expect(s.endsWith("Request-Target:/orders/v1/status/BKD-20261228-ABCDEFGH")).toBe(true);
    expect(s).not.toContain("Digest:");
  });

  it("signature = HMACSHA256= + base64(HMAC-SHA256(secret, string-to-sign))", () => {
    const manual =
      "HMACSHA256=" +
      createHmac("sha256", SECRET)
        .update(stringToSign({ ...headers, target: "/api/doku/webhook", digest: dokuDigest(body) }))
        .digest("base64");
    expect(dokuSignature({ ...headers, target: "/api/doku/webhook", body }, SECRET)).toBe(manual);
  });
});

describe("verifikasi notifikasi", () => {
  const target = "/api/doku/webhook";
  const signature = dokuSignature({ ...headers, target, body }, SECRET);
  const input = { ...headers, signature, target, rawBody: body };

  it("valid untuk body & kunci yang benar", () => expect(verifyDokuSignature(input, SECRET)).toBe(true));
  it("tidak valid bila body diubah (mis. nominal)", () => expect(verifyDokuSignature({ ...input, rawBody: body.replace("48000", "1000") }, SECRET)).toBe(false));
  it("tidak valid untuk kunci lain", () => expect(verifyDokuSignature(input, SECRET + "x")).toBe(false));
  it("tidak valid bila Request-Id diganti", () => expect(verifyDokuSignature({ ...input, requestId: "lain" }, SECRET)).toBe(false));
  it("tidak valid bila path target berbeda", () => expect(verifyDokuSignature({ ...input, target: "/api/lain" }, SECRET)).toBe(false));
  it("signature kosong/aneh tidak membuat error", () => {
    expect(verifyDokuSignature({ ...input, signature: "" }, SECRET)).toBe(false);
    expect(verifyDokuSignature({ ...input, signature: "HMACSHA256=pendek" }, SECRET)).toBe(false);
    expect(verifyDokuSignature({ ...input, signature: signature.replace("HMACSHA256=", "") }, SECRET)).toBe(false);
  });
});

describe("payload notifikasi", () => {
  it("menerima payload + field tambahan (parse longgar)", () => {
    const r = notificationSchema.safeParse({ ...JSON.parse(body), channel: { id: "QRIS" }, additional_info: { origin: { product: "CHECKOUT" } } });
    expect(r.success).toBe(true);
  });
  it("menolak tanpa invoice_number / status", () => {
    expect(notificationSchema.safeParse({ order: { amount: 1 }, transaction: { status: "SUCCESS" } }).success).toBe(false);
    expect(notificationSchema.safeParse({ order: { invoice_number: "X", amount: 1 } }).success).toBe(false);
  });
});

describe("parseDokuAmount", () => {
  it.each([
    [48000, 48000],
    ["48000", 48000],
    ["48000.00", 48000],
    ["48000.50", null],
    [48000.5, null],
    [-1, null],
    ["1e5", null],
    ["", null],
  ] as const)("%s → %s", (input, expected) => expect(parseDokuAmount(input)).toBe(expected));
});

describe("decideDokuAction", () => {
  it.each([
    ["SUCCESS", "paid"],
    // Checkout: pelanggan bisa mencoba metode lain, jadi FAILED diabaikan.
    ["FAILED", "ignore"],
    ["PENDING", "pending"],
    ["EXPIRED", "expired"],
    ["TIMEOUT", "expired"],
    ["REFUNDED", "ignore"],
    ["VOIDED", "ignore"],
    ["success", "paid"],
  ])("%s → %s", (status, expected) => expect(decideDokuAction(status)).toBe(expected));
});

describe("generateOrderCode", () => {
  it("format & tanggal WIB, muat batas invoice DOKU (≤30)", () => {
    const code = generateOrderCode(new Date("2026-12-25T18:30:00Z")); // 01:30 WIB tgl 26
    expect(code).toMatch(/^BKD-20261226-[A-Z2-9]{8}$/);
    expect(code.length).toBeLessThanOrEqual(30);
  });
  it("unik", () => expect(new Set(Array.from({ length: 200 }, () => generateOrderCode())).size).toBe(200));
});
