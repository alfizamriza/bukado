import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { requireUser } from "@/lib/auth";
import { getCatalog } from "@/lib/catalog";
import { getDemoMusic } from "@/lib/demo-music";
import { templateFontVariables } from "@/templates/fonts";
import { getTemplateDefinition } from "@/templates/registry";

export async function generateMetadata({ params }: PageProps<"/demo/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = (await getCatalog()).templates.find((x) => x.slug === slug);
  return { title: t ? `Demo ${t.name}` : "Demo", robots: { index: false } };
}

/**
 * Demo template dengan data contoh, wajib login.
 * Dikunci di sini, bukan di proxy: judul dan gambar pratinjau (WhatsApp) link demo
 * tetap terbaca, sedangkan isi demo baru dikirim setelah sesi terverifikasi.
 */
export default function DemoPage({ params }: PageProps<"/demo/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-screen animate-pulse bg-lavender/40" aria-hidden="true" />}>
      <Demo params={params} />
    </Suspense>
  );
}

async function Demo({ params }: Pick<PageProps<"/demo/[slug]">, "params">) {
  const { slug } = await params;
  const template = (await getCatalog()).templates.find((t) => t.slug === slug);
  const def = template ? getTemplateDefinition(template.componentKey) : undefined;
  if (!template || !def) notFound();
  await requireUser(`/demo/${template.slug}`);
  const { Component } = def;
  // Musik demo pilihan admin (Spotify / pustaka), atau musik bawaan orisinal.
  const music = def.music ? await getDemoMusic(template.id, def.key) : { musicUrl: null, spotify: null };
  const data = music.spotify ? { ...def.sample, theme: { ...def.sample.theme, music: null, spotify: music.spotify } } : def.sample;

  return (
    <div className={`kado-pelanggan ${templateFontVariables}`}>
      <Component data={data} mode="demo" musicUrl={music.musicUrl} />
      {/* Bilah aksi demo */}
      <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-3">
        <div className="flex w-full max-w-md items-center gap-2 rounded-full bg-ink/95 p-2 pl-4 text-white shadow-2xl backdrop-blur">
          <LogoMark size={26} />
          <Link href={`/template/${template.slug}`} className="min-w-0 flex-1 truncate text-sm font-bold hover:underline">
            {template.name}
          </Link>
          <Link href={`/beli/${template.slug}`} className="btn btn-sun shrink-0 px-4 py-2.5 text-sm">
            Gunakan template
          </Link>
        </div>
      </div>
    </div>
  );
}
