import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { TemplateThumb } from "@/components/catalog/TemplateCard";
import { PriceTag } from "@/components/catalog/TemplateCardView";
import { Reveal } from "@/components/motion/Reveal";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getCatalog } from "@/lib/catalog";
import { formatRupiah } from "@/lib/format";
import { getTemplateDefinition } from "@/templates/registry";

export async function generateMetadata({ params }: PageProps<"/template/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = (await getCatalog()).templates.find((x) => x.slug === slug);
  return t ? { title: t.name, description: t.tagline ?? t.description ?? undefined } : { title: "Template tidak ditemukan" };
}

export default function TemplateDetailPage({ params }: PageProps<"/template/[slug]">) {
  return (
    <div className="meja flex min-h-screen flex-col overflow-x-clip">
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<Skeleton dark className="mx-auto my-16 h-96 max-w-5xl rounded-3xl" />}>
          <Detail params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}

async function Detail({ params }: Pick<PageProps<"/template/[slug]">, "params">) {
  const { slug } = await params;
  const { templates } = await getCatalog();
  const template = templates.find((t) => t.slug === slug);
  if (!template) notFound();
  const def = getTemplateDefinition(template.componentKey);

  return (
    <>
      <section className="px-4 pb-16 pt-10">
        <div className="mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-[1fr_1.1fr]">
          <Reveal variant="pop" className="mx-auto w-full max-w-xs">
            <div className="polaroid" style={{ "--tilt": "-3deg" } as CSSProperties}>
              <div className="aspect-[3/4] overflow-hidden rounded-[2px] bg-lavender">
                <TemplateThumb template={template} />
              </div>
              <p className="pt-3 text-center font-hand text-2xl leading-tight" aria-hidden="true">
                {template.name}
              </p>
            </div>
          </Reveal>
          <div>
            <Link href={`/katalog?kategori=${template.category.slug}`} className="inline-block rounded-[18px_22px_16px_24px] border-2 border-bg px-3 py-1 font-hand text-lg hover:bg-white/10">
              {template.category.name}
            </Link>
            <h1 className="mt-4 text-[clamp(3rem,7vw,5rem)] leading-[0.95]">{template.name}</h1>
            {template.tagline ? <p className="mt-3 text-lg text-bg/85">{template.tagline}</p> : null}
            <div className="mt-6 inline-block rounded-xl bg-bg px-5 py-4 text-ink">
              <PriceTag template={template} size="lg" />
              {template.lifetimePrice !== null && !template.isFree ? (
                <p className="mt-1 text-sm text-muted">
                  atau <b className="text-ink">Selamanya {formatRupiah(template.lifetimePrice)}</b> sekali bayar
                </p>
              ) : null}
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={`/demo/${template.slug}`} className="btn btn-ghost">
                Lihat demo
              </Link>
              <Link href={`/beli/${template.slug}`} className="btn btn-primary">
                {template.isFree ? "Gunakan gratis" : "Gunakan template"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="sheet mx-3 mb-20 grid max-w-5xl gap-10 px-5 py-10 sm:px-10 sm:py-12 md:grid-cols-[1.2fr_1fr] lg:mx-auto">
        <div>
          <h2 className="text-4xl">Tentang template ini</h2>
          <p className="mt-3 leading-relaxed text-muted">{template.description}</p>
          {def ? (
            <>
              <h3 className="mt-8 text-3xl">Bagian yang bisa kamu atur</h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {def.schema.sections.map((s) => (
                  <li key={s.id} className="flex items-center gap-2 rounded-2xl bg-paper px-4 py-3 text-sm font-semibold">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-xs text-white" aria-hidden="true">
                      ✓
                    </span>
                    {s.label}
                    {s.toggleable ? <span className="ml-auto shrink-0 rounded-full bg-lavender/60 px-2 py-0.5 text-xs font-normal text-muted">opsional</span> : null}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
        <aside className="card h-fit p-6">
          <h2 className="text-3xl">Cara kerja</h2>
          <ol className="mt-4 grid gap-4 text-sm">
            {[
              ["Pilih paket", "7 hari, 30 hari, 1 tahun, Selamanya, atau atur sendiri jumlah harinya."],
              ["Edit dari HP", "Ganti teks, foto, warna, font, dan musik. Draft tersimpan otomatis."],
              ["Publish & bagikan", "Dapat link pilihanmu + QR cantik. Masa aktif mulai saat publish pertama."],
            ].map(([title, desc], i) => (
              <li key={title} className="flex gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary font-bold text-white">{i + 1}</span>
                <span>
                  <b className="block text-ink">{title}</b>
                  <span className="text-muted">{desc}</span>
                </span>
              </li>
            ))}
          </ol>
        </aside>
      </section>
    </>
  );
}
