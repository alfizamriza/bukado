import Link from "next/link";
import { brand } from "@brand";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { FormaHeading } from "./FormaHeading";
import { FormaReveal } from "./FormaReveal";
import "./forma.css";

/** Tanggal berlaku kebijakan. Ubah setiap kali isi FAQ, refund, atau syarat diubah. */
export const POLICY_UPDATED = "27 Desember 2026";

const LINKS = [
  { href: "/faq", label: "FAQ" },
  { href: "/syarat", label: "Syarat & ketentuan" },
  { href: "/refund", label: "Kebijakan refund" },
  { href: "/privasi", label: "Privasi" },
  { href: "/kontak", label: "Kontak" },
] as const;

type InfoHref = (typeof LINKS)[number]["href"];

/** Eyebrow & baris kedua judul (gaya Forma) per halaman. */
const HEADINGS: Record<InfoHref, { eyebrow: string; emphasis: string }> = {
  "/faq": { eyebrow: "Sedikit kejelasan", emphasis: "Jawaban yang jelas." },
  "/syarat": { eyebrow: "Aturan main", emphasis: "Adil untuk semua." },
  "/refund": { eyebrow: "Jaminan layanan", emphasis: "Kendala? Uang kembali." },
  "/privasi": { eyebrow: "Data & keamanan", emphasis: "Datamu tetap milikmu." },
  "/kontak": { eyebrow: "Hubungi kami", emphasis: "Kami siap membantu." },
};

export const waLink = (text?: string) =>
  `https://wa.me/${brand.contact.phoneIntl}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

/**
 * Kerangka halaman informasi publik (FAQ, syarat, refund, privasi, kontak):
 * intro + menu di kolom kiri (sticky di desktop), isi berupa accordion di kanan.
 */
export function LegalPage({
  title,
  intro,
  current,
  showUpdated = true,
  children,
}: {
  title: string;
  intro: string;
  current: InfoHref;
  showUpdated?: boolean;
  children: React.ReactNode;
}) {
  const heading = HEADINGS[current];
  return (
    <div className="fq-page meja flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 px-3 pb-20 pt-3 sm:px-4">
        <section className="sheet fq-section mx-auto max-w-[1112px]">
          <div className="fq-wrap fq-grid">
            <div className="fq-intro">
              <FormaHeading eyebrow={heading.eyebrow} title={`${title}.`} emphasis={heading.emphasis} lead={intro} />
              <FormaReveal>
                <nav aria-label="Halaman informasi" className="fq-nav">
                  {LINKS.map((l) => (
                    <Link key={l.href} href={l.href} aria-current={l.href === current ? "page" : undefined}>
                      {l.label}
                    </Link>
                  ))}
                </nav>
                {showUpdated ? <p className="fq-updated">Terakhir diperbarui: {POLICY_UPDATED}.</p> : null}
              </FormaReveal>
            </div>
            <FormaReveal className="fq-list">{children}</FormaReveal>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

/** Satu bagian kebijakan, tampil sebagai baris accordion (+/−). */
export function Section({ id, title, open, children }: { id?: string; title: React.ReactNode; open?: boolean; children: React.ReactNode }) {
  return (
    <details id={id} open={open}>
      <summary>{title}</summary>
      <div className="fq-answer">{children}</div>
    </details>
  );
}
