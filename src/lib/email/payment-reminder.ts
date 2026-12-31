import { brand } from "@brand";

/*
 * Email "ingatkan pembayaran" (murni: tanpa jaringan/DB, diuji unit).
 * Klien email tidak mendukung CSS variable, flex, SVG, atau WebP, jadi tata letaknya
 * tabel dengan gaya inline dan gambarnya PNG. Warna tetap dari bukado.config.ts.
 */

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

export type EmailContent = { subject: string; html: string; text: string };

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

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
const EXACT: Record<string, string> = { CREDIT_CARD: "Kartu kredit/debit", VIRTUAL_ACCOUNT: "Virtual Account", ONLINE_TO_OFFLINE: "Gerai", EMONEY: "E-wallet" };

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
  const c = brand.colors;
  const serif = "'Instrument Serif',Georgia,'Times New Roman',serif";
  const sans = "Outfit,'Segoe UI',Helvetica,Arial,sans-serif";
  const name = r.customerName?.replace(/\s+/g, " ").trim().slice(0, 80) || "Pelanggan";
  const payUrl = `${r.siteUrl}/bayar/${r.orderCode}`;
  const wa = `https://wa.me/${brand.contact.phoneIntl}`;

  const rows: [string, string][] = [
    ["Nomor pesanan", r.orderCode],
    ["Template", r.templateName],
    ["Paket", r.packageName],
    ...(r.methodLabel ? [["Metode pembayaran", r.methodLabel] as [string, string]] : []),
    ["Batas pembayaran", `${r.expiresLabel} WIB`],
  ];

  const subject = `Pengingat pembayaran pesanan ${r.orderCode}`;
  const intro = `Terima kasih telah memesan di ${brand.name}. Pesanan Anda sudah kami siapkan, dan saat ini masih menunggu pembayaran.`;
  const deadline = `Mohon selesaikan pembayaran sebelum ${r.expiresLabel} WIB. Setelah batas waktu tersebut, pesanan akan ditutup otomatis.`;
  const ignore = "Jika Anda sudah membayar, abaikan email ini. Status pesanan akan diperbarui otomatis setelah pembayaran kami terima.";

  const text = [
    `Halo ${name},`,
    "",
    intro,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    `Total pembayaran: ${r.total}`,
    "",
    deadline,
    "",
    `Bayar sekarang: ${payUrl}`,
    "",
    ignore,
    "",
    "Salam hangat,",
    `Tim ${brand.name}`,
    `Bantuan WhatsApp: ${brand.contact.phone} (${brand.contact.hours})`,
  ].join("\n");

  const detail = rows
    .map(
      ([k, v]) => `
            <tr>
              <td style="padding:9px 12px 9px 0;border-bottom:1px solid ${c.lavender};font:400 14px/1.5 ${sans};color:${c.muted};vertical-align:top;">${escapeHtml(k)}</td>
              <td align="right" style="padding:9px 0;border-bottom:1px solid ${c.lavender};font:600 14px/1.5 ${sans};color:${c.ink};vertical-align:top;">${escapeHtml(v)}</td>
            </tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(subject)}</title>
<style>@media (max-width:480px){.isi{padding-left:22px!important;padding-right:22px!important}}</style>
</head>
<body style="margin:0;padding:0;background:${c["primary-900"]};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Total ${escapeHtml(r.total)}, bayar sebelum ${escapeHtml(r.expiresLabel)} WIB.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${c["primary-900"]}" style="background:${c["primary-900"]};">
  <tr>
    <td align="center" style="padding:32px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
        <tr>
          <td align="center" style="padding:0 0 22px;">
            <a href="${r.siteUrl}" style="text-decoration:none;color:${c.bg};font:400 28px/40px ${serif};">
              <img src="${r.siteUrl}/brand/email/logo.png" width="40" height="40" alt="" style="border:0;vertical-align:middle;margin-right:8px;">${brand.name}</a>
          </td>
        </tr>
        <tr><td height="6" bgcolor="${c.primary}" style="height:6px;font-size:0;line-height:0;background:${c.primary};border-radius:16px 16px 0 0;">&nbsp;</td></tr>
        <tr>
          <td class="isi" bgcolor="${c.paper}" style="background:${c.paper};border-radius:0 0 16px 16px;padding:32px 40px 36px;">
            <div style="text-align:center;">
              <img src="${r.siteUrl}/brand/email/surat.png" width="104" alt="" style="border:0;display:inline-block;height:auto;">
            </div>
            <h1 style="margin:14px 0 24px;text-align:center;font:400 34px/1.15 ${serif};color:${c.ink};">Pesanan Anda menunggu pembayaran</h1>
            <p style="margin:0 0 12px;font:600 16px/1.6 ${sans};color:${c.ink};">Halo ${escapeHtml(name)},</p>
            <p style="margin:0 0 22px;font:400 16px/1.6 ${sans};color:${c.ink};">${escapeHtml(intro)}</p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${detail}
            <tr>
              <td style="padding:16px 12px 0 0;font:600 15px/1.5 ${sans};color:${c.ink};">Total pembayaran</td>
              <td align="right" style="padding:16px 0 0;font:400 30px/1.1 ${serif};color:${c["primary-600"]};white-space:nowrap;">${escapeHtml(r.total)}</td>
            </tr>
            </table>
            <p style="margin:24px 0;font:400 16px/1.6 ${sans};color:${c.ink};">${escapeHtml(deadline)}</p>
            <table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;">
              <tr>
                <td align="center" bgcolor="${c.primary}" style="background:${c.primary};border-radius:8px;">
                  <a href="${payUrl}" style="display:inline-block;padding:15px 38px;font:600 17px/1.2 ${sans};color:#FFFFFF;text-decoration:none;">Bayar sekarang</a>
                </td>
              </tr>
            </table>
            <p style="margin:20px 0 0;text-align:center;font:400 13px/1.6 ${sans};color:${c.muted};">Tombol tidak berfungsi? Buka tautan ini:<br><a href="${payUrl}" style="color:${c["primary-600"]};word-break:break-all;">${payUrl}</a></p>
            <p style="margin:26px 0 0;padding-top:20px;border-top:1px dashed ${c["sun-600"]};font:400 14px/1.6 ${sans};color:${c.muted};">${escapeHtml(ignore)}</p>
            <p style="margin:18px 0 0;font:400 15px/1.6 ${sans};color:${c.ink};">Salam hangat,<br><strong>Tim ${brand.name}</strong></p>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:22px 16px 0;font:400 13px/1.7 ${sans};color:${c.sun};">
            Butuh bantuan? WhatsApp <a href="${wa}" style="color:${c.bg};">${brand.contact.phone}</a><br>
            ${brand.contact.hours}<br>
            ${brand.name} · ${brand.contact.city}, ${brand.contact.province}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

  return { subject, html, text };
}
