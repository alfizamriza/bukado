import Link from "next/link";
import { brand } from "@brand";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

/** Tanggal berlaku kebijakan. Ubah setiap kali isi FAQ, refund, atau syarat diubah. */
export const POLICY_UPDATED = "27 Desember 2026";

const LINKS = [
  { href: "/faq", label: "FAQ" },
  { href: "/syarat", label: "Syarat & ketentuan" },
  { href: "/refund", label: "Kebijakan refund" },
  { href: "/kontak", label: "Kontak" },
] as const;

export const waLink = (text?: string) =>
  `https://wa.me/${brand.contact.phoneIntl}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

/** Kerangka halaman informasi publik (FAQ, syarat, refund, kontak). */
export function LegalPage({
  title,
  intro,
  current,
  showUpdated = true,
  children,
}: {
  title: string;
  intro: string;
  current: (typeof LINKS)[number]["href"];
  showUpdated?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <SiteHeader />
      <section className="bg-primary bg-dots px-4 pb-20 pt-12 text-center text-white">
        <h1 className="title-shadow text-[clamp(2.2rem,6vw,3.6rem)] font-extrabold leading-none">{title}</h1>
        <p className="mx-auto mt-3 max-w-xl text-[#E2D7FF]">{intro}</p>
      </section>
      <main className="mx-auto -mt-12 w-full max-w-3xl flex-1 px-4 pb-20 sm:px-6">
        <nav aria-label="Halaman informasi" className="mb-4 flex flex-wrap justify-center gap-2">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={l.href === current ? "page" : undefined}
              className={
                l.href === current
                  ? "rounded-full bg-ink px-4 py-2 text-sm font-bold text-white"
                  : "rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink shadow-sm ring-1 ring-lavender hover:bg-lavender/40"
              }
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <article className="card grid gap-6 p-6 sm:p-9">
          {children}
          {showUpdated ? <p className="text-xs text-muted">Terakhir diperbarui: {POLICY_UPDATED}.</p> : null}
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}

/** Satu bagian bernomor/berjudul di dalam halaman kebijakan. */
export function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="grid gap-2.5">
      <h2 className="text-lg font-extrabold text-ink">{title}</h2>
      <div className="grid gap-2.5 leading-relaxed text-muted">{children}</div>
    </section>
  );
}
