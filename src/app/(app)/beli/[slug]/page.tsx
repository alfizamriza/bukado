import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { TemplateThumb } from "@/components/catalog/TemplateCard";
import { requireUser } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import { isMidtransConfigured } from "@/lib/env.server";
import { loadCheckout } from "@/lib/payments/checkout";
import { UUID_RE } from "@/lib/projects/server";
import { createClient } from "@/lib/supabase/server";
import { BuyForm } from "./BuyForm";
import { FreeClaim } from "./FreeClaim";

export const metadata: Metadata = { title: "Pilih paket" };

export default function BuyPage({
  params,
  searchParams,
}: PageProps<"/beli/[slug]">) {
  return (
    <Suspense
      fallback={
        <div
          className="h-96 animate-pulse rounded-3xl bg-lavender/50"
          aria-hidden="true"
        />
      }
    >
      <Buy params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Buy({
  params,
  searchParams,
}: Pick<PageProps<"/beli/[slug]">, "params" | "searchParams">) {
  const { slug } = await params;
  const sp = await searchParams;
  const extendId =
    typeof sp.perpanjang === "string" && UUID_RE.test(sp.perpanjang)
      ? sp.perpanjang
      : null;
  const user = await requireUser(
    extendId ? `/beli/${slug}?perpanjang=${extendId}` : `/beli/${slug}`,
  );
  const data = await loadCheckout(slug);
  if (!data) notFound();

  // Perpanjangan: projek milik user (RLS) dengan template yang sama.
  let extend: { id: string; title: string } | null = null;
  if (extendId) {
    const supabase = await createClient();
    const { data: p } = await supabase
      .from("projects")
      .select("id, title, template_id, is_lifetime, disabled_at")
      .eq("id", extendId)
      .maybeSingle();
    if (!p || p.template_id !== data.template.id || p.disabled_at) notFound();
    if (p.is_lifetime) redirect(`/dashboard/projek/${p.id}`);
    extend = { id: p.id, title: p.title };
  }
  const card = (await getCatalog().catch(() => null))?.templates.find(
    (t) => t.slug === slug,
  );
  const free = data.template.isFree && !extend;
  let existingFree: string | null = null;
  if (free) {
    const supabase = await createClient();
    const { data: own } = await supabase
      .from("projects")
      .select("id")
      .eq("template_id", data.template.id)
      .eq("is_free_claim", true)
      .eq("user_id", user.id)
      .maybeSingle();
    existingFree = own?.id ?? null;
  }

  return (
    <div className="grid gap-8">
      <header className="flex items-center gap-5">
        {card ? (
          <div className="hidden h-28 w-20 shrink-0 rotate-[-4deg] overflow-hidden rounded-2xl bg-lavender shadow-[0_6px_0_var(--brand-lavender)] sm:block">
            <TemplateThumb template={card} />
          </div>
        ) : null}
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-accent-600">
            {data.template.categoryName}
          </p>
          <h1 className="text-4xl font-extrabold text-ink">
            {extend ? `Perpanjang: ${extend.title}` : data.template.name}
          </h1>
          {free ? (
            <p className="text-muted">
              Template ini gratis.{" "}
              <Link
                href={`/demo/${slug}`}
                className="font-semibold text-primary underline"
              >
                Lihat demo
              </Link>
            </p>
          ) : extend ? (
            <p className="text-muted">
              Template {data.template.name}. Pilih tambahan durasi, lalu bayar.
              Link &amp; QR tetap sama.
            </p>
          ) : (
            <p className="text-muted">
              Pilih durasi, lalu bayar. Editor langsung terbuka setelah
              pembayaran lunas.{" "}
              <Link
                href={`/demo/${slug}`}
                className="font-semibold text-primary underline"
              >
                Lihat demo
              </Link>
            </p>
          )}
        </div>
      </header>

      {free ? (
        <FreeClaim
          slug={slug}
          freeDays={data.template.freeDays}
          existingProjectId={existingFree}
        />
      ) : (
        <BuyForm
          slug={slug}
          template={{
            effectivePricePerDay: data.template.effectivePricePerDay,
            pricePerDay: data.template.pricePerDay,
            promoPercent: data.template.promoPercent,
            lifetimePrice: data.template.lifetimePrice,
          }}
          packages={data.packages}
          rules={data.rules}
          paymentReady={isMidtransConfigured()}
          extendProjectId={extend?.id}
        />
      )}
    </div>
  );
}
