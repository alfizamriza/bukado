import type { CatalogTemplate } from "@/lib/catalog";
import { getTemplateDefinition } from "@/templates/registry";
import { TemplateCardView } from "./TemplateCardView";

/** Thumbnail template: gambar unggahan admin, atau thumbnail bawaan komponen. */
export function TemplateThumb({ template, className }: { template: Pick<CatalogTemplate, "name" | "thumbnailUrl" | "componentKey">; className?: string }) {
  if (template.thumbnailUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- gambar dari Supabase Storage
    return <img src={template.thumbnailUrl} alt={`Pratinjau ${template.name}`} className={`h-full w-full object-cover ${className ?? ""}`} loading="lazy" />;
  }
  const Thumb = getTemplateDefinition(template.componentKey)?.Thumbnail;
  return Thumb ? <Thumb className={`h-full w-full ${className ?? ""}`} /> : <div className="h-full w-full bg-lavender" />;
}

/** Kartu template di katalog dan beranda. */
export function TemplateCard({ template, index, tilt }: { template: CatalogTemplate; index?: number; tilt?: string }) {
  return <TemplateCardView template={template} thumb={<TemplateThumb template={template} />} index={index} tilt={tilt} />;
}
