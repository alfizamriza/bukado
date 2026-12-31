import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@brand";
import { LegalPage, Section, waLink } from "@/components/legal/LegalPage";
import { MEDIA_RETENTION_DAYS } from "@/lib/projects/retention";

export const metadata: Metadata = {
  title: "Syarat & ketentuan",
  description: `Aturan penggunaan layanan template digital ${brand.name}: akun, pembayaran, masa aktif, konten, dan tanggung jawab.`,
};

const ul = "grid list-disc gap-1.5 pl-5";

export default function TermsPage() {
  return (
    <LegalPage
      title="Syarat & ketentuan"
      intro={`Dengan membuat akun atau membeli template di ${brand.name}, kamu menyetujui ketentuan berikut.`}
      current="/syarat"
    >
      <Section open title="1. Layanan">
        <p>
          {brand.name} menyediakan template web digital (undangan, kartu ucapan, dan hadiah digital) yang dapat kamu isi sendiri lalu dibagikan lewat link dan kode QR. Layanan
          dijalankan secara online dari {brand.contact.city}, {brand.contact.province}, {brand.contact.country}.
        </p>
      </Section>

      <Section title="2. Akun">
        <ul className={ul}>
          <li>Kamu wajib memberikan email yang aktif dan bertanggung jawab menjaga kerahasiaan akunmu.</li>
          <li>Satu akun dapat memiliki banyak projek. Semua aktivitas di akunmu dianggap dilakukan olehmu.</li>
          <li>Pengguna di bawah 17 tahun sebaiknya menggunakan layanan dengan pendampingan orang tua atau wali.</li>
        </ul>
      </Section>

      <Section title="3. Harga dan pembayaran">
        <ul className={ul}>
          <li>Harga tercantum di halaman template dalam Rupiah, berupa sewa per hari atau paket Selamanya. Total akhir (termasuk diskon dan kode promo) ditampilkan sebelum kamu membayar.</li>
          <li>Pembayaran diproses oleh penyedia payment gateway resmi melalui metode yang tersedia saat checkout. {brand.name} tidak menyimpan data kartu atau rekeningmu.</li>
          <li>Pesanan dianggap lunas hanya setelah kami menerima konfirmasi pembayaran yang sah dari penyedia pembayaran. Template langsung aktif di akunmu setelah itu.</li>
        </ul>
      </Section>

      <Section title="4. Masa aktif">
        <ul className={ul}>
          <li>Untuk paket sewa, masa aktif mulai dihitung saat link kado pertama kali diterbitkan. Jika belum diterbitkan dalam 30 hari setelah pembayaran, masa aktif mulai berjalan otomatis.</li>
          <li>Selama masa aktif, isi projek dapat diedit dan link kado dapat dibuka siapa saja yang memiliki link tersebut.</li>
          <li>Setelah masa aktif berakhir, link kado tidak lagi dapat dibuka. Masa aktif dapat diperpanjang dari dashboard. </li>
          <li>
            Bila tidak diperpanjang, foto projek, foto photobooth, dan tanda tangan penerima dihapus permanen {MEDIA_RETENTION_DAYS} hari setelah masa aktif berakhir dan tidak dapat dikembalikan.
            Projek yang dibeli sebelum aturan ini berlaku tetap disimpan 30 hari, kecuali sudah diperpanjang dengan aturan baru.
          </li>
          <li>Paket Selamanya aktif selama layanan {brand.name} beroperasi.</li>
        </ul>
      </Section>

      <Section title="5. Konten milik pengguna">
        <ul className={ul}>
          <li>Teks, foto, musik pilihan, tanda tangan, dan isi lain yang kamu masukkan tetap milikmu. Kamu memberi kami izin terbatas untuk menyimpan dan menampilkannya semata-mata agar kado dapat berfungsi.</li>
          <li>Kamu menjamin memiliki hak atas konten yang diunggah dan izin dari orang yang tampil di foto.</li>
          <li>
            Dilarang memuat konten yang melanggar hukum Indonesia, pornografi, ujaran kebencian, perundungan, penipuan, atau yang melanggar hak cipta dan privasi orang lain.
          </li>
          <li>Kami berhak menonaktifkan projek yang melanggar ketentuan ini tanpa refund.</li>
        </ul>
      </Section>

      <Section title="6. Data dari penerima kado">
        <p>
          Beberapa template meminta penerima mengirim balasan, misalnya tanda tangan atau harapan. Balasan itu disimpan secara privat dan hanya dapat dilihat oleh pemilik projek di
          dashboard. Pemilik projek bertanggung jawab memberi tahu penerima dan dapat menghapus balasan kapan saja.
        </p>
      </Section>

      <Section title="7. Hak kekayaan intelektual">
        <p>
          Desain, kode, dan aset template adalah milik {brand.name} atau pemberi lisensinya. Pembelian memberi hak pakai untuk projek di akunmu, bukan hak untuk menyalin, menjual
          ulang, atau mendistribusikan template.
        </p>
      </Section>

      <Section title="8. Refund">
        <p>
          Ketentuan pengembalian dana diatur dalam{" "}
          <Link href="/refund" className="font-semibold text-primary underline">
            Kebijakan refund
          </Link>
          .
        </p>
      </Section>

      <Section title="9. Batasan tanggung jawab">
        <ul className={ul}>
          <li>Kami berupaya menjaga layanan tetap tersedia, tetapi tidak menjamin bebas gangguan, misalnya karena pemeliharaan atau gangguan penyedia infrastruktur.</li>
          <li>Kami tidak bertanggung jawab atas kerugian akibat link kado dibagikan pemilik kepada pihak yang tidak diinginkan.</li>
          <li>Tanggung jawab kami atas suatu pesanan paling besar sebesar nominal yang kamu bayarkan untuk pesanan tersebut.</li>
        </ul>
      </Section>

      <Section title="10. Perubahan ketentuan dan hukum yang berlaku">
        <p>
          Ketentuan ini dapat kami perbarui sewaktu-waktu. Tanggal pembaruan tercantum di bawah. Ketentuan ini tunduk pada hukum Republik Indonesia, dan perselisihan diupayakan
          selesai secara musyawarah lebih dulu.
        </p>
      </Section>

      <Section title="11. Kontak">
        <p>
          Pertanyaan tentang ketentuan ini: WhatsApp{" "}
          <a href={waLink()} className="font-semibold text-primary underline" target="_blank" rel="noopener noreferrer">
            {brand.contact.phone}
          </a>{" "}
          atau lihat halaman{" "}
          <Link href="/kontak" className="font-semibold text-primary underline">
            Kontak
          </Link>
          .
        </p>
      </Section>
    </LegalPage>
  );
}
