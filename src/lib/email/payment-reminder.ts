import { brand } from "@brand";

import { emailHtml, emailText, greetingName, type EmailContent, type EmailParts } from "./layout";

/* Email "ingatkan pembayaran" (murni: tanpa jaringan/DB, diuji unit). */

export type PaymentReminder = {
  /** Nama pelanggan dari profil; kosong → sapaan umum. */
  customerName: string | null;
  orderCode: string;
  templateName: string;
  packageName: string;
  /** Mis. "Virtual Account BCA"; null bila pelanggan belum memilih metode. */
  methodLabel: string | null;
  /** Sudah diformat, mis. "Rp 48.000". */
  total: string;
  /** Sudah diformat dalam WIB, mis. "25 Des 2026, 19.30". */
  expiresLabel: string;
  /** Origin situs tanpa garis miring di akhir. */
  siteUrl: string;
};

/** Bank dan merek yang ditulis dengan huruf besar atau ejaan khusus. */
const WORDS: Record<string, string> = {
  BCA: "BCA", BRI: "BRI", BNI: "BNI", BSI: "BSI", BTN: "BTN", BNC: "BNC", BJB: "BJB", BSS: "BSS", CIMB: "CIMB",
  OVO: "OVO", DANA: "DANA", DOKU: "DOKU", QRIS: "QRIS", LINKAJA: "LinkAja", SHOPEEPAY: "ShopeePay", SHOPEE: "Shopee",
};
const PREFIXES: [string, string][] = [
  ["VIRTUAL_ACCOUNT_", "Virtual Account "],
  ["EMONEY_", ""],
  ["ONLINE_TO_OFFLINE_", "Gerai "],
  ["PEER_TO_PEER_", "PayLater "],
  ["DIRECT_DEBIT_", "Direct Debit "],
];
const EXACT: Record<string, string> = {
  KIPAY_QRIS: "QRIS", CREDIT_CARD: "Kartu kredit/debit", VIRTUAL_ACCOUNT: "Virtual Account", ONLINE_TO_OFFLINE: "Gerai", EMONEY: "E-wallet" };

/** Channel DOKU → nama yang dimengerti pelanggan, mis. VIRTUAL_ACCOUNT_BANK_MANDIRI. */
export function paymentMethodLabel(channel: string | null | undefined): string | null {
  const id = channel?.trim().toUpperCase();
  if (!id || id === "UNKNOWN" || !/^[A-Z0-9_]{2,64}$/.test(id)) return null;
  if (EXACT[id]) return EXACT[id];
  const [prefix, label] = PREFIXES.find(([p]) => id.startsWith(p)) ?? ["", ""];
  const rest = id
    .slice(prefix.length)
    .split("_")
    .filter(Boolean)
    .map((w) => WORDS[w] ?? w[0] + w.slice(1).toLowerCase())
    .join(" ");
  return (label + rest).trim() || null;
}

export function paymentReminderEmail(r: PaymentReminder): EmailContent {
  const parts: EmailParts = {
    subject: `Pengingat pembayaran pesanan ${r.orderCode}`,
    preheader: `Total ${r.total}, bayar sebelum ${r.expiresLabel} WIB.`,
    heading: "Pesanan Anda menunggu pembayaran",
    name: greetingName(r.customerName),
    intro: `Terima kasih telah memesan di ${brand.name}. Pesanan Anda sudah kami siapkan, dan saat ini masih menunggu pembayaran.`,
    rows: [
      ["Nomor pesanan", r.orderCode],
      ["Template", r.templateName],
      ["Paket", r.packageName],
      ...(r.methodLabel ? [["Metode pembayaran", r.methodLabel] as [string, string]] : []),
      ["Batas pembayaran", `${r.expiresLabel} WIB`],
    ],
    total: { label: "Total pembayaran", value: r.total },
    body: `Mohon selesaikan pembayaran sebelum ${r.expiresLabel} WIB. Setelah batas waktu tersebut, pesanan akan ditutup otomatis.`,
    button: { label: "Bayar sekarang", url: `${r.siteUrl}/bayar/${r.orderCode}` },
    note: "Jika Anda sudah membayar, abaikan email ini. Status pesanan akan diperbarui otomatis setelah pembayaran kami terima.",
    siteUrl: r.siteUrl,
  };
  return { subject: parts.subject, html: emailHtml(parts), text: emailText(parts) };
}
