import { describe, expect, it } from "vitest";
import { paymentMethodLabel, paymentReminderEmail, type PaymentReminder } from "@/lib/email/payment-reminder";
import { reminderWaitMs } from "@/lib/payments/reminder";

const base: PaymentReminder = {
  customerName: "Raka Pratama",
  orderCode: "BKD-20261231-ABCD2345",
  templateName: "Kolam Tenang",
  packageName: "30 Hari",
  methodLabel: "Virtual Account BCA",
  total: "Rp 48.000",
  expiresLabel: "1 Jan 2027, 19.30",
  siteUrl: "https://contoh.test",
};

describe("paymentReminderEmail", () => {
  it("menyapa pelanggan, memuat rincian, dan menuju halaman bayarnya", () => {
    const m = paymentReminderEmail(base);
    expect(m.subject).toContain(base.orderCode);
    for (const body of [m.html, m.text]) {
      for (const s of ["Halo Raka Pratama,", "Kolam Tenang", "30 Hari", "Virtual Account BCA", "Rp 48.000", "1 Jan 2027, 19.30 WIB"]) expect(body).toContain(s);
      expect(body).toContain("https://contoh.test/bayar/BKD-20261231-ABCD2345");
    }
  });

  it("nama pelanggan tidak bisa menyisipkan HTML", () => {
    const { html } = paymentReminderEmail({ ...base, customerName: `<img src=x onerror="a">` });
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img src=x onerror=&quot;a&quot;&gt;");
  });

  it("nama dan metode boleh kosong", () => {
    const { html, text } = paymentReminderEmail({ ...base, customerName: "  ", methodLabel: null });
    expect(text).toContain("Halo Pelanggan,");
    expect(html).not.toContain("Metode pembayaran");
  });
});

describe("paymentMethodLabel", () => {
  it.each([
    ["VIRTUAL_ACCOUNT_BCA", "Virtual Account BCA"],
    ["VIRTUAL_ACCOUNT_BANK_MANDIRI", "Virtual Account Bank Mandiri"],
    ["EMONEY_SHOPEEPAY", "ShopeePay"],
    ["QRIS", "QRIS"],
    ["CREDIT_CARD", "Kartu kredit/debit"],
    ["unknown", null],
    [null, null],
  ])("%s → %s", (input, expected) => expect(paymentMethodLabel(input)).toBe(expected));
});

describe("reminderWaitMs", () => {
  const now = Date.parse("2026-12-31T12:00:00Z");
  it("boleh bila belum pernah atau sudah lewat 3 jam", () => {
    expect(reminderWaitMs(null, now)).toBe(0);
    expect(reminderWaitMs("2026-12-31T09:00:00Z", now)).toBe(0);
  });
  it("menunggu sisa waktu bila baru dikirim", () => expect(reminderWaitMs("2026-12-31T11:00:00Z", now)).toBe(2 * 3600_000));
});
