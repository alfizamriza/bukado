import type { Metadata } from "next";
import { brand } from "@brand";
import { LegalPage, Section, waLink } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Kontak",
  description: `Hubungi ${brand.name}: WhatsApp dan telepon ${brand.contact.phone}, ${brand.contact.city}, ${brand.contact.province}.`,
};

export default function ContactPage() {
  const c = brand.contact;
  return (
    <LegalPage title="Kontak" intro="Ada pertanyaan, kendala, atau permintaan refund? Hubungi kami." current="/kontak" showUpdated={false}>
      <div className="fq-block grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-lavender">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">WhatsApp &amp; telepon</p>
          <p className="mt-1 text-2xl font-extrabold text-ink">{c.phone}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={waLink("Halo Bukado, saya mau bertanya.")} className="btn btn-primary px-4 py-2 text-sm" target="_blank" rel="noopener noreferrer">
              Chat WhatsApp
            </a>
            <a href={`tel:+${c.phoneIntl}`} className="btn btn-outline px-4 py-2 text-sm">
              Telepon
            </a>
          </div>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-lavender">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Lokasi usaha</p>
          <address className="mt-1 not-italic">
            <span className="block text-2xl font-extrabold text-ink">{c.city}</span>
            <span className="block text-muted">
              {c.province}, {c.country}
            </span>
          </address>
          <p className="mt-3 text-sm text-muted">Layanan sepenuhnya online, tanpa toko fisik.</p>
        </div>
      </div>

      <Section title="Jam layanan">
        <p>{c.hours}. Pesan di luar jam layanan dibalas pada jam layanan berikutnya.</p>
      </Section>

      <Section title="Agar cepat dibantu">
        <p>Sertakan email akun dan kode order (lihat menu Dashboard → Pembayaran) bila pertanyaanmu tentang pembayaran atau template yang sudah dibeli.</p>
      </Section>

      <Section title="Pemilik usaha">
        <p>
          {brand.name} — {brand.description}
        </p>
      </Section>
    </LegalPage>
  );
}
