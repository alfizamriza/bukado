import { brand } from "@brand";
import { emailHtml, emailText, greetingName, type EmailContent, type EmailParts } from "./layout";

/* Email peringatan sebelum foto dihapus (murni: tanpa jaringan/DB, diuji unit). */

export type PhotoNotice = {
  customerName: string | null;
  projectTitle: string;
  templateName: string;
  /** Tanggal WIB, mis. "25 Des 2026". */
  expiredLabel: string;
  purgeLabel: string;
  projectId: string;
  siteUrl: string;
};

export function photoNoticeEmail(n: PhotoNotice): EmailContent {
  const parts: EmailParts = {
    subject: `Foto di "${n.projectTitle.replace(/\s+/g, " ").trim()}" akan dihapus ${n.purgeLabel}`,
    preheader: `Perpanjang sebelum ${n.purgeLabel} supaya foto tetap tersimpan.`,
    heading: "Masa aktif kado Anda sudah berakhir",
    name: greetingName(n.customerName),
    intro: `Terima kasih telah memakai ${brand.name}. Masa aktif kado Anda sudah berakhir, jadi link-nya tidak bisa dibuka untuk sementara.`,
    rows: [
      ["Projek", n.projectTitle],
      ["Template", n.templateName],
      ["Masa aktif berakhir", n.expiredLabel],
      ["Foto dihapus mulai", n.purgeLabel],
    ],
    body: `Perpanjang sebelum ${n.purgeLabel} supaya foto tetap tersimpan. Setelah tanggal itu, foto dihapus permanen dan tidak dapat dikembalikan. Teks, link, dan QR tetap tersimpan.`,
    button: { label: "Perpanjang sekarang", url: `${n.siteUrl}/dashboard/projek/${n.projectId}` },
    note: "Jika Anda sudah memperpanjang atau tidak membutuhkan foto itu lagi, abaikan email ini.",
    siteUrl: n.siteUrl,
  };
  return { subject: parts.subject, html: emailHtml(parts), text: emailText(parts) };
}
