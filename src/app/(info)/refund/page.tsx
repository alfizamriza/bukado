import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@brand";
import { LegalPage, Section, waLink } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Kebijakan refund",
  description: `Kapan pembayaran template ${brand.name} bisa dikembalikan dan bagaimana cara mengajukannya.`,
};

const ul = "grid list-disc gap-1.5 pl-5";

export default function RefundPage() {
  return (
    <LegalPage
      title="Kebijakan refund"
      intro="Produk kami digital dan aktif seketika. Karena itu refund berlaku untuk kendala yang membuat template tidak bisa dipakai."
      current="/refund"
    >
      <Section open title="1. Refund penuh diberikan jika">
        <ul className={ul}>
          <li>Pembayaran berhasil, tetapi template tidak aktif di akunmu dan kami tidak bisa mengaktifkannya dalam 3×24 jam sejak laporan diterima.</li>
          <li>Template mengalami kerusakan teknis dari sisi {brand.name} sehingga tidak bisa diedit atau dibuka, dan tidak dapat kami perbaiki dalam 3×24 jam sejak laporan diterima.</li>
          <li>Kamu tertagih dua kali (pembayaran ganda) atau nominal yang terpotong berbeda dari total yang tertera saat checkout. Kelebihan bayar dikembalikan.</li>
        </ul>
      </Section>

      <Section title="2. Refund tidak diberikan jika">
        <ul className={ul}>
          <li>Template sudah aktif dan dapat digunakan, termasuk jika link kado sudah diterbitkan atau dibagikan.</li>
          <li>Kamu berubah pikiran, salah memilih template, atau salah memilih durasi setelah pembayaran berhasil. Coba demo gratis di katalog sebelum membeli.</li>
          <li>Masa aktif sewa sudah berjalan atau sudah berakhir.</li>
          <li>Kendala berasal dari perangkat, jaringan, atau aplikasi pihak ketiga milik pengguna/penerima (misalnya browser lama atau kuota habis).</li>
          <li>Projek dinonaktifkan karena melanggar <Link href="/syarat" className="font-semibold text-primary underline">Syarat &amp; ketentuan</Link>.</li>
          <li>Template gratis atau hasil klaim gratis.</li>
        </ul>
      </Section>

      <Section title="3. Cara mengajukan refund">
        <ol className="grid list-decimal gap-1.5 pl-5">
          <li>
            Hubungi kami lewat WhatsApp{" "}
            <a href={waLink("Halo Bukado, saya mau mengajukan refund.")} className="font-semibold text-primary underline" target="_blank" rel="noopener noreferrer">
              {brand.contact.phone}
            </a>{" "}
            paling lambat 7 hari sejak tanggal pembayaran.
          </li>
          <li>Sertakan email akun, kode order (lihat menu Dashboard → Pembayaran), dan penjelasan singkat kendala beserta tangkapan layar bila ada.</li>
          <li>Kami memeriksa dan membalas paling lambat 3×24 jam pada hari kerja.</li>
        </ol>
      </Section>

      <Section title="4. Proses pengembalian dana">
        <ul className={ul}>
          <li>Refund yang disetujui dikembalikan sebesar nominal yang kamu bayar, melalui metode pembayaran asal atau transfer ke rekening atas nama pemilik akun.</li>
          <li>Dana diproses paling lambat 7 hari kerja setelah disetujui. Waktu dana masuk dapat bergantung pada bank atau penyedia pembayaran.</li>
          <li>Setelah refund selesai, akses template pada projek terkait dicabut.</li>
        </ul>
      </Section>
    </LegalPage>
  );
}
