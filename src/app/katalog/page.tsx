import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { CatalogSearch } from "@/components/catalog/CatalogSearch";
import { TemplateCard } from "@/components/catalog/TemplateCard";
import { Illustration } from "@/components/meja/Doodle";
import { Reveal } from "@/components/motion/Reveal";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getCatalog } from "@/lib/catalog";
import { searchTemplates } from "@/lib/catalog-search";

export const metadata: Metadata = {
  title: "Katalog template",
  description:
    "Pilih template undangan digital, kartu ucapan, dan hadiah digital. Coba demonya gratis dengan akun Bukado.",
};

const CARD_GRID =
  "grid grid-cols-2 gap-x-3.5 gap-y-9 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4";

export default function CatalogPage({ searchParams }: PageProps<"/katalog">) {
  return (
    <div className="meja flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1112px] flex-1 px-4 pb-20 pt-3 sm:pt-5">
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
      <div className="sheet">
        <div className="paper-grid grid items-end gap-6 rounded-[22px] px-5 py-8 sm:px-11 sm:pb-9 sm:pt-11 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-9">
          <div>
            <h1 className="text-[44px] leading-[0.95] text-[var(--brand-primary)] sm:text-[62px]">
              Pilih momenmu.
              <br />
              <span className="font-hand tracking-normal">Coba dulu, gratis.</span>
            </h1>
            <p className="mt-3 max-w-[52ch]">
              Cukup masuk untuk mencoba semua demo. Bayar hanya saat kamu mau
              memakai templatenya.
            </p>
          </div>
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
        </div>
      </div>

      <div className="mb-10 mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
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
        <p className="font-hand text-lg leading-snug" aria-live="polite">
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
              <TemplateCard template={t} index={i} />
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="card grid justify-items-center gap-3 px-6 py-14 text-center text-ink">
          <Illustration name="kosong" className="aspect-[800/759] w-48 text-[var(--brand-primary)]" />
          <h2 className="text-4xl">Belum ada yang cocok</h2>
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
      className={`inline-flex items-center gap-2 rounded-[18px_22px_16px_24px] border-2 px-4 py-1.5 font-hand text-lg transition ${
        active
          ? "border-primary bg-primary text-white"
          : "border-bg text-bg hover:bg-white/10"
      }`}
    >
      {label}
      <span className="opacity-80">{count}</span>
    </Link>
  );
}

function CatalogSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton dark className="h-52 rounded-[34px]" />
      <div className={`mt-12 ${CARD_GRID}`}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} dark className="aspect-[3/5] rounded" />
        ))}
      </div>
    </div>
  );
}
