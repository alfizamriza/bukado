import { brand } from "@brand";

/*
 * Kerangka email pelanggan (murni: tanpa jaringan/DB).
 * Klien email tidak mendukung CSS variable, flex, SVG, atau WebP, jadi tata letaknya
 * tabel dengan gaya inline dan gambarnya PNG. Warna tetap dari bukado.config.ts.
 */

export type EmailContent = { subject: string; html: string; text: string };

export type EmailParts = {
  subject: string;
  /** Cuplikan di daftar kotak masuk. */
  preheader: string;
  heading: string;
  name: string;
  intro: string;
  rows: [string, string][];
  /** Baris penutup yang menonjol di bawah rincian (opsional). */
  total?: { label: string; value: string };
  body: string;
  button: { label: string; url: string };
  note: string;
  /** Origin situs tanpa garis miring di akhir. */
  siteUrl: string;
};

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Nama dari profil → sapaan yang aman; kosong → "Pelanggan". */
export const greetingName = (name: string | null) => name?.replace(/\s+/g, " ").trim().slice(0, 80) || "Pelanggan";

export function emailText(e: EmailParts): string {
  return [
    `Halo ${e.name},`,
    "",
    e.intro,
    "",
    ...e.rows.map(([k, v]) => `${k}: ${v}`),
    ...(e.total ? [`${e.total.label}: ${e.total.value}`] : []),
    "",
    e.body,
    "",
    `${e.button.label}: ${e.button.url}`,
    "",
    e.note,
    "",
    "Salam hangat,",
    `Tim ${brand.name}`,
    `Bantuan WhatsApp: ${brand.contact.phone} (${brand.contact.hours})`,
  ].join("\n");
}

export function emailHtml(e: EmailParts): string {
  const c = brand.colors;
  const serif = "'Instrument Serif',Georgia,'Times New Roman',serif";
  const sans = "Outfit,'Segoe UI',Helvetica,Arial,sans-serif";
  const wa = `https://wa.me/${brand.contact.phoneIntl}`;

  const detail = e.rows
    .map(
      ([k, v]) => `
            <tr>
              <td style="padding:9px 12px 9px 0;border-bottom:1px solid ${c.lavender};font:400 14px/1.5 ${sans};color:${c.muted};vertical-align:top;">${escapeHtml(k)}</td>
              <td align="right" style="padding:9px 0;border-bottom:1px solid ${c.lavender};font:600 14px/1.5 ${sans};color:${c.ink};vertical-align:top;">${escapeHtml(v)}</td>
            </tr>`,
    )
    .join("");

  const total = e.total
    ? `
            <tr>
              <td style="padding:16px 12px 0 0;font:600 15px/1.5 ${sans};color:${c.ink};">${escapeHtml(e.total.label)}</td>
              <td align="right" style="padding:16px 0 0;font:400 30px/1.1 ${serif};color:${c["primary-600"]};white-space:nowrap;">${escapeHtml(e.total.value)}</td>
            </tr>`
    : "";

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(e.subject)}</title>
<style>@media (max-width:480px){.isi{padding-left:22px!important;padding-right:22px!important}}</style>
</head>
<body style="margin:0;padding:0;background:${c["primary-900"]};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(e.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${c["primary-900"]}" style="background:${c["primary-900"]};">
  <tr>
    <td align="center" style="padding:32px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
        <tr>
          <td align="center" style="padding:0 0 22px;">
            <a href="${e.siteUrl}" style="text-decoration:none;color:${c.bg};font:400 28px/40px ${serif};">
              <img src="${e.siteUrl}/brand/email/logo.png" width="40" height="40" alt="" style="border:0;vertical-align:middle;margin-right:8px;">${brand.name}</a>
          </td>
        </tr>
        <tr><td height="6" bgcolor="${c.primary}" style="height:6px;font-size:0;line-height:0;background:${c.primary};border-radius:16px 16px 0 0;">&nbsp;</td></tr>
        <tr>
          <td class="isi" bgcolor="${c.paper}" style="background:${c.paper};border-radius:0 0 16px 16px;padding:32px 40px 36px;">
            <div style="text-align:center;">
              <img src="${e.siteUrl}/brand/email/surat.png" width="104" alt="" style="border:0;display:inline-block;height:auto;">
            </div>
            <h1 style="margin:14px 0 24px;text-align:center;font:400 34px/1.15 ${serif};color:${c.ink};">${escapeHtml(e.heading)}</h1>
            <p style="margin:0 0 12px;font:600 16px/1.6 ${sans};color:${c.ink};">Halo ${escapeHtml(e.name)},</p>
            <p style="margin:0 0 22px;font:400 16px/1.6 ${sans};color:${c.ink};">${escapeHtml(e.intro)}</p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${detail}${total}
            </table>
            <p style="margin:24px 0;font:400 16px/1.6 ${sans};color:${c.ink};">${escapeHtml(e.body)}</p>
            <table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;">
              <tr>
                <td align="center" bgcolor="${c.primary}" style="background:${c.primary};border-radius:8px;">
                  <a href="${e.button.url}" style="display:inline-block;padding:15px 38px;font:600 17px/1.2 ${sans};color:#FFFFFF;text-decoration:none;">${escapeHtml(e.button.label)}</a>
                </td>
              </tr>
            </table>
            <p style="margin:20px 0 0;text-align:center;font:400 13px/1.6 ${sans};color:${c.muted};">Tombol tidak berfungsi? Buka tautan ini:<br><a href="${e.button.url}" style="color:${c["primary-600"]};word-break:break-all;">${e.button.url}</a></p>
            <p style="margin:26px 0 0;padding-top:20px;border-top:1px dashed ${c["sun-600"]};font:400 14px/1.6 ${sans};color:${c.muted};">${escapeHtml(e.note)}</p>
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
}
