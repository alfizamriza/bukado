import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import type { CardTemplate } from "@/lib/catalog";
import { formatRupiah } from "@/lib/format";

/*
 * Tampilan kartu tanpa registry template, supaya bisa dipakai Client Component
 * (preview admin) tanpa ikut mengirim kode semua template ke browser.
 */

export function PriceTag({ template, size = "md" }: { template: CardTemplate; size?: "md" | "lg" }) {
  if (template.isFree) {
    return (
      <p className={size === "lg" ? "text-lg" : "text-sm"}>
        <span className="font-bold text-primary">Gratis</span>
        <span className="text-muted"> · {template.freeDays ? `aktif ${template.freeDays} hari` : "aktif selamanya"}</span>
      </p>
    );
  }
  return (
    <p className={size === "lg" ? "text-lg" : "text-sm"}>
      {template.promoPercent ? <span className="mr-1.5 text-muted line-through">{formatRupiah(template.pricePerDay)}</span> : null}
      <span className="font-bold text-primary">mulai {formatRupiah(template.effectivePricePerDay)}</span>
      <span className="text-muted">/hari</span>
    </p>
  );
}

/** Sudut miring polaroid & selotip, berulang supaya terlihat ditempel tangan. */
const TILTS = ["-0.7deg", "0.9deg", "-1deg", "0.6deg", "0.8deg", "-0.9deg", "0.5deg"];

/** Kartu template: polaroid yang ditempel selotip di atas meja. */
export function TemplateCardView({ template, thumb, index = 0, tilt }: { template: CardTemplate; thumb: ReactNode; index?: number; tilt?: string }) {
  const style = { "--tilt": tilt ?? TILTS[index % TILTS.length], "--tape": index % 2 ? "3deg" : "-4deg" } as CSSProperties;
  return (
    <article className="polaroid" style={style}>
      <Link href={`/template/${template.slug}`} className="relative block aspect-[3/4] overflow-hidden rounded-[2px] bg-lavender" aria-label={`Lihat detail ${template.name}`}>
        {thumb}
        {!template.isFree && template.promoPercent ? (
          <span className="absolute bottom-2 right-2 rotate-[-4deg] bg-primary px-2.5 py-1 text-sm font-bold text-white">-{template.promoPercent}%</span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col px-0.5 pt-3">
        <h3 className="font-hand text-xl leading-tight tracking-normal sm:text-2xl">
          <Link href={`/template/${template.slug}`} className="hover:text-primary">
            {template.name}
          </Link>
        </h3>
        <PriceTag template={template} />
        <div className="mt-auto flex flex-col gap-2 pt-3 sm:flex-row">
          <Link href={`/demo/${template.slug}`} className="btn btn-outline flex-1 whitespace-nowrap px-1.5 py-2.5 text-sm">
            Lihat demo
          </Link>
          <Link href={`/beli/${template.slug}`} className="btn btn-primary flex-1 whitespace-nowrap px-1.5 py-2.5 text-sm">
            Gunakan
          </Link>
        </div>
      </div>
    </article>
  );
}
