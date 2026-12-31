import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CatalogSearch } from "@/components/catalog/CatalogSearch";
import { CompactTemplateCard } from "@/components/catalog/TemplateCard";
import { FormaHeading } from "@/components/legal/FormaHeading";
import { FormaReveal } from "@/components/legal/FormaReveal";
import { Reveal } from "@/components/motion/Reveal";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getCatalog } from "@/lib/catalog";
import { searchTemplates } from "@/lib/catalog-search";

export const metadata: Metadata = {
  title: "Katalog template",
  description:
    "Pilih template undangan digital, kartu ucapan, dan hadiah digital. Coba demonya gratis tanpa login.",
};

const CARD_GRID =
  "grid gap-x-5 gap-y-8 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4";

export default function CatalogPage({ searchParams }: PageProps<"/katalog">) {
  return (
    <div className="fq-page flex min-h-screen flex-col">
      <SiteHeader />
      <main className="fq-wrap flex-1 pb-[72px] pt-11">
        <Suspense fallback={<CatalogSkeleton />}>
          <CatalogResults searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

async function CatalogResults({
  searchParams,
}: Pick<PageProps<"/katalog">, "searchParams">) {
  const params = await searchParams;
  const category =
    typeof params.kategori === "string" ? params.kategori : undefined;
  const query = typeof params.q === "string" ? params.q.slice(0, 80) : "";
  const { categories, templates } = await getCatalog();
  const activeCategory = categories.find((c) => c.slug === category)?.slug;
  const { results, correctedQuery } = searchTemplates(templates, {
    category: activeCategory,
    query,
  });
  const elsewhere =
    activeCategory && !results.length
      ? searchTemplates(templates, { query }).results.length
      : 0;

  const href = (cat?: string) => {
    const sp = new URLSearchParams();
    if (cat) sp.set("kategori", cat);
    if (query) sp.set("q", query);
    const s = sp.toString();
    return s ? `/katalog?${s}` : "/katalog";
  };

  return (
    <>
      <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-12">
        <div>
          <FormaHeading
            compact
            eyebrow="Katalog template"
            title="Pilih momenmu."
            emphasis="Coba dulu, gratis."
            lead="Semua template bisa dicoba tanpa login. Bayar hanya saat kamu mau memakainya."
          />
        </div>
        <FormaReveal className="relative z-20">
          <CatalogSearch
            key={`${activeCategory ?? ""}|${query}`}
            query={query}
            category={activeCategory}
            items={templates.map((t) => ({
              slug: t.slug,
              name: t.name,
              tagline: t.tagline,
              description: t.description,
              category: t.category,
            }))}
          />
        </FormaReveal>
      </div>

      <div className="mb-5 mt-7 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <nav aria-label="Filter kategori" className="flex flex-wrap gap-2">
          <Chip
            href={href()}
            active={!activeCategory}
            label="Semua"
            count={templates.length}
          />
          {categories.map((c) => (
            <Chip
              key={c.id}
              href={href(c.slug)}
              active={activeCategory === c.slug}
              label={c.name}
              count={c.templateCount}
            />
          ))}
        </nav>
        <p className="text-sm text-muted" aria-live="polite">
          {results.length} template
          {query ? ` untuk “${correctedQuery ?? query}”` : ""}
          {correctedQuery ? (
            <span className="block">
              Tidak ada yang persis “{query}”, jadi kami tampilkan yang mirip.
            </span>
          ) : null}
        </p>
      </div>

      {results.length ? (
        <div className={CARD_GRID}>
          {results.map((t, i) => (
            <Reveal key={t.id} variant="up" delay={(i % 4) * 0.08}>
              <CompactTemplateCard template={t} />
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="card grid justify-items-center gap-3 px-6 py-14 text-center">
          <p className="text-4xl" aria-hidden="true">
            🔍
          </p>
          <h2 className="text-2xl font-extrabold">Belum ada yang cocok</h2>
          <p className="text-muted">
            Coba kata kunci lain atau lihat semua template.
          </p>
          {elsewhere ? (
            <Link
              href={`/katalog?${new URLSearchParams({ q: query })}`}
              className="btn btn-primary"
            >
              Cari di semua kategori ({elsewhere})
            </Link>
          ) : null}
          <Link href="/katalog" className="btn btn-sun">
            Lihat semua
          </Link>
        </div>
      )}
    </>
  );
}

function Chip({
  href,
  active,
  label,
  count,
}: {
  href: string;
  active: boolean;
  label: string;
  count: number;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition ${
        active
          ? "bg-primary text-white shadow-[0_4px_0_var(--brand-primary-900)]"
          : "bg-lavender/60 text-ink hover:bg-lavender"
      }`}
    >
      {label}
      <span
        className={`rounded-full px-2 text-xs ${active ? "bg-white/20" : "bg-white"}`}
      >
        {count}
      </span>
    </Link>
  );
}

function CatalogSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="card h-32 animate-pulse" />
      <div className={`mt-12 ${CARD_GRID}`}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card aspect-[3/5] animate-pulse" />
        ))}
      </div>
    </div>
  );
}
