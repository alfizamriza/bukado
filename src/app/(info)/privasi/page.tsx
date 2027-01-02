import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@brand";
import { LegalPage, Section, waLink } from "@/components/legal/LegalPage";
import { MEDIA_RETENTION_DAYS } from "@/lib/projects/retention";

export const metadata: Metadata = {
  title: "Kebijakan privasi",
  description: `Data apa yang dikumpulkan ${brand.name}, untuk apa, disimpan di mana, dan bagaimana kamu bisa mengatur atau menghapusnya.`,
};

const ul = "grid list-disc gap-1.5 pl-5";

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Kebijakan privasi"
      intro="Kami hanya mengumpulkan data yang dibutuhkan agar kado digitalmu bisa dibuat, dibayar, dan dibuka."
      current="/privasi"
    >
      <Section open title="1. Data yang kami kumpulkan">
        <ul className={ul}>
          <li>
            <strong className="text-ink">Data akun:</strong> email, nama, dan foto profil (jika masuk dengan Google), serta kata sandi yang disimpan dalam bentuk hash (tidak bisa dibaca, termasuk oleh kami).
          </li>
          <li>
            <strong className="text-ink">Isi projek:</strong> teks, foto, rekaman suara, tanda tangan, pilihan musik atau tautan Spotify, dan isi lain yang kamu masukkan ke template.
          </li>
          <li>
            <strong className="text-ink">Data transaksi:</strong> kode order, template, durasi, nominal, metode, dan status pembayaran. Data kartu atau rekening diproses langsung oleh
            penyedia pembayaran dan tidak kami simpan.
          </li>
          <li>
            <strong className="text-ink">Balasan penerima kado:</strong> pada template tertentu, penerima dapat mengirim tanda tangan atau harapan. Kami tidak meminta nama, email,
            atau nomor telepon penerima.
          </li>
          <li>
            <strong className="text-ink">Data teknis:</strong> alamat IP dan informasi browser yang dipakai sementara untuk keamanan, misalnya membatasi spam, serta cookie sesi
            agar kamu tetap masuk.
          </li>
        </ul>
      </Section>

      <Section title="2. Cara kami menggunakan data">
        <ul className={ul}>
          <li>Membuat dan mengelola akun, projek, dan link kado.</li>
          <li>Memproses pembayaran, mengaktifkan template, dan menghitung masa aktif.</li>
          <li>Menampilkan balasan penerima hanya kepada pemilik projek.</li>
          <li>Menjaga keamanan layanan dan mencegah penyalahgunaan.</li>
          <li>Membalas pertanyaan dan permintaan bantuan atau refund.</li>
        </ul>
        <p>Kami tidak menjual data pribadi dan tidak memakainya untuk iklan.</p>
      </Section>

      <Section title="3. Siapa yang dapat melihat data">
        <ul className={ul}>
          <li>Isi kado yang sudah diterbitkan dapat dilihat siapa saja yang memiliki link-nya. Bagikan link hanya kepada orang yang kamu tuju.</li>
          <li>Draf, data transaksi, dan balasan penerima hanya dapat dilihat oleh pemilik akun.</li>
          <li>Admin {brand.name} dapat mengakses data seperlunya untuk bantuan, verifikasi pembayaran, atau menangani pelanggaran.</li>
        </ul>
      </Section>

      <Section title="4. Pihak ketiga yang membantu layanan">
        <ul className={ul}>
          <li>Penyedia basis data, autentikasi, dan penyimpanan file (Supabase).</li>
          <li>Penyedia hosting website (Vercel).</li>
          <li>Penyedia payment gateway resmi untuk memproses pembayaran.</li>
          <li>Google, jika kamu memilih masuk dengan akun Google.</li>
          <li>Spotify, jika projekmu memutar lagu dari Spotify. Pemutar Spotify dimuat dari server Spotify.</li>
        </ul>
        <p>Pihak ketiga tersebut hanya menerima data yang dibutuhkan untuk menjalankan fungsinya.</p>
      </Section>

      <Section title="5. Penyimpanan dan keamanan">
        <ul className={ul}>
          <li>Data dikirim melalui koneksi terenkripsi (HTTPS). Akses data dibatasi per akun di tingkat basis data.</li>
          <li>Tanda tangan penerima disimpan di penyimpanan privat dan hanya dapat diunduh pemilik projek melalui link sementara.</li>
          <li>
            Foto dan rekaman suara projek sewa, foto photobooth, dan tanda tangan penerima dihapus permanen {MEDIA_RETENTION_DAYS} hari setelah masa aktif berakhir bila projek tidak diperpanjang.
            Projek yang dibeli sebelum aturan ini berlaku tetap disimpan 30 hari, kecuali sudah diperpanjang dengan aturan baru.
          </li>
          <li>
            Data transaksi disimpan selama dibutuhkan untuk pencatatan keuangan dan
            kewajiban hukum.
          </li>
        </ul>
      </Section>

      <Section title="6. Hak kamu">
        <ul className={ul}>
          <li>Melihat dan mengubah isi projek kapan saja selama masa aktif.</li>
          <li>Menghapus balasan penerima dari dashboard.</li>
          <li>Meminta salinan atau penghapusan akun beserta datanya dengan menghubungi kami. Data transaksi yang wajib disimpan tidak ikut terhapus.</li>
        </ul>
      </Section>

      <Section title="7. Anak-anak">
        <p>Layanan ini tidak ditujukan untuk anak di bawah 13 tahun. Pengguna di bawah 17 tahun sebaiknya menggunakan layanan dengan pendampingan orang tua atau wali.</p>
      </Section>

      <Section title="8. Perubahan kebijakan">
        <p>
          Kebijakan ini dapat kami perbarui. Tanggal pembaruan tercantum di bawah. Ketentuan penggunaan layanan diatur dalam{" "}
          <Link href="/syarat" className="font-semibold text-primary underline">
            Syarat &amp; ketentuan
          </Link>
          .
        </p>
      </Section>

      <Section title="9. Kontak">
        <p>
          Pertanyaan atau permintaan terkait data pribadi: WhatsApp{" "}
          <a href={waLink("Halo Bukado, saya punya pertanyaan tentang data pribadi saya.")} className="font-semibold text-primary underline" target="_blank" rel="noopener noreferrer">
            {brand.contact.phone}
          </a>{" "}
          ({brand.contact.city}, {brand.contact.province}).
        </p>
      </Section>
    </LegalPage>
  );
}
