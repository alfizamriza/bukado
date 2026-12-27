import type { Metadata } from "next";
import Link from "next/link";
import { brand } from "@brand";
import { LegalPage, waLink } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "FAQ",
  description: `Pertanyaan yang sering diajukan tentang template digital ${brand.name}: cara beli, pembayaran, masa aktif, edit, dan refund.`,
};

const a = "font-semibold text-primary underline";

const FAQ: { q: string; a: React.ReactNode }[] = [
  {
    q: `Apa itu ${brand.name}?`,
    a: `${brand.name} menyediakan template web digital — undangan, kartu ucapan, dan hadiah digital — yang kamu isi sendiri, lalu dibagikan lewat link dan kode QR. Penerima cukup membuka link di browser, tanpa memasang aplikasi.`,
  },
  {
    q: "Bisa dicoba dulu sebelum membeli?",
    a: (
      <>
        Bisa. Setiap template di{" "}
        <Link href="/katalog" className={a}>
          katalog
        </Link>{" "}
        punya demo gratis tanpa login.
      </>
    ),
  },
  {
    q: "Bagaimana cara membeli?",
    a: "Pilih template, tekan Gunakan template, masuk atau daftar akun, pilih durasi sewa atau paket Selamanya, lalu bayar. Setelah pembayaran terkonfirmasi, template langsung muncul di dashboard dan siap diedit.",
  },
  {
    q: "Metode pembayaran apa saja yang tersedia?",
    a: "Pembayaran diproses oleh payment gateway resmi. Metode yang tersedia (misalnya QRIS, transfer virtual account, atau e-wallet) ditampilkan saat checkout. Kami tidak menyimpan data kartu atau rekeningmu.",
  },
  {
    q: "Kapan masa aktif sewa mulai dihitung?",
    a: "Saat link kado pertama kali kamu terbitkan, jadi kamu bisa menyiapkan isinya dulu. Jika belum diterbitkan dalam 30 hari setelah pembayaran, masa aktif mulai berjalan otomatis. Paket Selamanya tidak punya batas waktu.",
  },
  {
    q: "Apa yang terjadi saat masa aktif habis?",
    a: "Link kado tidak bisa dibuka lagi. Kamu bisa memperpanjang dari dashboard. Data projek yang tidak diperpanjang dapat dihapus 30 hari setelah masa aktif berakhir.",
  },
  {
    q: "Apakah isi kado bisa diedit setelah dibagikan?",
    a: "Bisa, selama masa aktif. Ubah di editor lalu terbitkan ulang; link dan kode QR tetap sama.",
  },
  {
    q: "Siapa yang bisa melihat kado saya?",
    a: "Siapa saja yang memiliki link-nya. Bagikan link hanya kepada orang yang kamu tuju. Balasan dari penerima, seperti tanda tangan atau harapan, hanya bisa dilihat oleh pemilik projek di dashboard.",
  },
  {
    q: "Bisakah saya mendapat refund?",
    a: (
      <>
        Refund penuh berlaku jika template tidak aktif atau rusak dan tidak bisa kami perbaiki dalam 3×24 jam, atau jika kamu tertagih ganda. Detailnya di{" "}
        <Link href="/refund" className={a}>
          Kebijakan refund
        </Link>
        .
      </>
    ),
  },
  {
    q: "Pembayaran sudah berhasil tetapi template belum aktif. Apa yang harus dilakukan?",
    a: (
      <>
        Buka Dashboard → Pembayaran dan muat ulang halaman; status biasanya terbarui dalam beberapa menit. Jika masih belum aktif, hubungi kami lewat{" "}
        <a href={waLink("Halo Bukado, pembayaran saya sudah berhasil tetapi template belum aktif.")} className={a} target="_blank" rel="noopener noreferrer">
          WhatsApp {brand.contact.phone}
        </a>{" "}
        dengan menyertakan kode order.
      </>
    ),
  },
  {
    q: "Bagaimana menghubungi Bukado?",
    a: (
      <>
        Lewat WhatsApp atau telepon {brand.contact.phone} ({brand.contact.hours}). Lihat juga halaman{" "}
        <Link href="/kontak" className={a}>
          Kontak
        </Link>
        .
      </>
    ),
  },
];

export default function FaqPage() {
  return (
    <LegalPage title="FAQ" intro="Pertanyaan yang paling sering ditanyakan tentang cara kerja, pembayaran, dan masa aktif." current="/faq">
      <div className="grid gap-3">
        {FAQ.map((item) => (
          <details key={item.q} className="group rounded-2xl bg-lavender/30 p-4 open:bg-lavender/50">
            <summary className="cursor-pointer list-none font-bold text-ink marker:hidden">
              <span className="flex items-start justify-between gap-3">
                {item.q}
                <span aria-hidden="true" className="text-primary transition-transform group-open:rotate-45">
                  +
                </span>
              </span>
            </summary>
            <div className="mt-2 leading-relaxed text-muted">{item.a}</div>
          </details>
        ))}
      </div>
    </LegalPage>
  );
}
