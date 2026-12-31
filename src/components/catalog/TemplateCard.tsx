import Link from "next/link";
import type { CatalogTemplate } from "@/lib/catalog";
import { formatRupiah } from "@/lib/format";
import { getTemplateDefinition } from "@/templates/registry";

/** Thumbnail template: gambar unggahan admin, atau thumbnail bawaan komponen. */
export function TemplateThumb({ template, className }: { template: CatalogTemplate; className?: string }) {
  if (template.thumbnailUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- gambar dari Supabase Storage
    return <img src={template.thumbnailUrl} alt={`Pratinjau ${template.name}`} className={`h-full w-full object-cover ${className ?? ""}`} loading="lazy" />;
  }
  const Thumb = getTemplateDefinition(template.componentKey)?.Thumbnail;
  return Thumb ? <Thumb className={`h-full w-full ${className ?? ""}`} /> : <div className="h-full w-full bg-lavender" />;
}

export function PriceTag({ template, size = "md" }: { template: CatalogTemplate; size?: "md" | "lg" }) {
  if (template.isFree) {
    return (
      <p className={size === "lg" ? "text-lg" : "text-sm"}>
        <span className="font-heading font-extrabold text-emerald-700">Gratis</span>
        <span className="text-muted"> · {template.freeDays ? `aktif ${template.freeDays} hari` : "aktif selamanya"}</span>
      </p>
    );
  }
  return (
    <p className={size === "lg" ? "text-lg" : "text-sm"}>
      {template.promoPercent ? <span className="mr-1.5 text-muted line-through">{formatRupiah(template.pricePerDay)}</span> : null}
      <span className="font-heading font-extrabold text-primary">mulai {formatRupiah(template.effectivePricePerDay)}</span>
      <span className="text-muted">/hari</span>
    </p>
  );
}

/** Kartu ringkas untuk katalog: poster, nama, harga, dan dua tombol saja. */
export function CompactTemplateCard({ template }: { template: CatalogTemplate }) {
  return (
    <article className="card group relative flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1.5">
      <Link href={`/template/${template.slug}`} className="relative block aspect-[3/4] overflow-hidden bg-lavender" aria-label={`Lihat detail ${template.name}`}>
        <TemplateThumb template={template} className="transition duration-500 group-hover:scale-105" />
        {!template.isFree && template.promoPercent ? (
          <span className="absolute right-3 top-3 rounded-full bg-accent px-2.5 py-1 font-heading text-xs font-extrabold text-ink shadow-[0_3px_0_var(--brand-accent-600)]">
            -{template.promoPercent}%
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <h2 className="text-[19px] font-extrabold leading-[26px] text-ink">
          <Link href={`/template/${template.slug}`} className="hover:text-primary">
            {template.name}
          </Link>
        </h2>
        <PriceTag template={template} />
        <div className="mt-auto flex gap-2 pb-[5px] pt-2.5">
          <Link href={`/demo/${template.slug}`} className="btn btn-outline flex-1 whitespace-nowrap px-2 py-2.5 text-sm">
            Lihat demo
          </Link>
          <Link href={`/beli/${template.slug}`} className="btn btn-primary flex-1 whitespace-nowrap px-2 py-2.5 text-sm">
            Gunakan
          </Link>
        </div>
      </div>
    </article>
  );
}

export function TemplateCard({ template }: { template: CatalogTemplate }) {
  return (
    <article className="card group relative flex flex-col overflow-hidden transition duration-300 hover:-translate-y-2 hover:rotate-[-1deg]">
      <Link href={`/template/${template.slug}`} className="relative block aspect-[3/4] overflow-hidden bg-lavender" aria-label={`Lihat detail ${template.name}`}>
        <TemplateThumb template={template} className="transition duration-500 group-hover:scale-105" />
        {template.isFree ? (
          <span className="absolute right-3 top-3 rounded-full bg-emerald-500 px-2.5 py-1 font-heading text-xs font-extrabold text-white shadow-[0_3px_0_#047857]">Gratis</span>
        ) : template.promoPercent ? (
          <span className="absolute right-3 top-3 rounded-full bg-accent px-2.5 py-1 font-heading text-xs font-extrabold text-ink shadow-[0_3px_0_var(--brand-accent-600)]">
            -{template.promoPercent}%
          </span>
        ) : null}
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-ink">{template.category.name}</span>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="text-2xl font-extrabold text-ink">
          <Link href={`/template/${template.slug}`} className="hover:text-primary">
            {template.name}
          </Link>
        </h3>
        {template.tagline ? <p className="text-sm text-muted">{template.tagline}</p> : null}
        <PriceTag template={template} />
        <div className="mt-auto flex gap-2 pt-3">
          <Link href={`/demo/${template.slug}`} className="btn btn-outline flex-1 px-3 py-2.5 text-sm">
            Lihat demo
          </Link>
          <Link href={`/beli/${template.slug}`} className="btn btn-primary flex-1 px-3 py-2.5 text-sm">
            Gunakan
          </Link>
        </div>
      </div>
    </article>
  );
}
