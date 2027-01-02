import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CardsSkeleton } from "@/components/ui/Skeleton";
import { BoothStrips } from "@/components/dashboard/BoothStrips";
import { JanjiResponses } from "@/components/dashboard/JanjiResponses";
import { QrDesigner } from "@/components/qr/QrDesigner";
import { CopyButton } from "@/components/ui/CopyButton";
import { requireUser } from "@/lib/auth";
import { BOOTH_TEMPLATE_KEY, listBoothStrips } from "@/lib/booth/server";
import { acceptedKinds, listJanjiResponses } from "@/lib/janji/server";
import { formatDateTimeWib, formatDateWib, requestTimeMs } from "@/lib/format";
import { getOrigin } from "@/lib/origin";
import { photoStatus } from "@/lib/projects/retention";
import { loadOwnProject } from "@/lib/projects/server";
import { parseQrConfig } from "@/lib/qr";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Detail projek", robots: { index: false } };

const DAY_MS = 86_400_000;
const wibDate = (ms: number) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 10);

export default function ProjectPage({ params }: PageProps<"/dashboard/projek/[projectId]">) {
  return (
    <Suspense fallback={<CardsSkeleton cards={2} />}>
      <Project params={params} />
    </Suspense>
  );
}

async function Project({ params }: Pick<PageProps<"/dashboard/projek/[projectId]">, "params">) {
  const { projectId } = await params;
  await requireUser(`/dashboard/projek/${projectId}`);
  const project = await loadOwnProject(projectId);
  if (!project) notFound();

  const supabase = await createClient();
  const now = requestTimeMs();
  const since = wibDate(now - 29 * DAY_MS);
  // RLS: hanya data projek milik user.
  const [{ data: views }, { data: history }, { data: extra }, { data: photo }] = await Promise.all([
    supabase.from("project_daily_views").select("day, views").eq("project_id", projectId).gte("day", since),
    supabase.from("project_slug_history").select("old_slug, replaced_at").eq("project_id", projectId).order("replaced_at", { ascending: false }),
    supabase.from("projects").select("qr_config, first_published_at").eq("id", projectId).single(),
    supabase.from("projects").select("retention_days, purge_notice_at, media_purged_at").eq("id", projectId).single(),
  ]);

  const byDay = new Map((views ?? []).map((v) => [v.day, v.views]));
  const days = Array.from({ length: 14 }, (_, i) => wibDate(now - (13 - i) * DAY_MS));
  const sum = (n: number) => Array.from({ length: n }, (_, i) => byDay.get(wibDate(now - i * DAY_MS)) ?? 0).reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...days.map((d) => byDay.get(d) ?? 0));

  const isBooth = project.template.componentKey === BOOTH_TEMPLATE_KEY;
  const strips = isBooth ? await listBoothStrips(projectId) : [];
  const responseKinds = acceptedKinds(project.template.componentKey);
  const janji = responseKinds.length ? await listJanjiResponses(projectId) : [];
  const opening = project.data.sections.pembuka;
  const receiver = (opening && typeof opening.untuk === "string" && opening.untuk.trim()) || "penerima";

  const origin = await getOrigin();
  const url = project.slug ? `${origin}/${project.slug}` : null;
  const { access } = project;

  const status =
    access.state === "ready"
      ? `Belum publish · ${access.pendingDays} hari mulai dihitung saat publish${access.startsBy ? ` (paling lambat ${formatDateWib(access.startsBy)})` : ""}`
      : access.state === "active"
        ? `Aktif sampai ${formatDateWib(access.activeUntil)}${access.autoStarted ? " · dimulai otomatis" : ""}`
        : access.state === "lifetime"
          ? "Aktif selamanya"
          : access.state === "expired"
            ? `Berakhir ${formatDateWib(access.activeUntil)}`
            : access.state === "disabled"
              ? "Dinonaktifkan admin"
              : "Menunggu pembayaran";

  const photos = photo ? photoStatus(access, photo, Boolean(project.lastPublishedAt && !project.publishedData)) : null;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/dashboard" className="text-sm font-semibold text-primary hover:underline">
            ← Dashboard
          </Link>
          <h1 className="mt-1 text-4xl font-extrabold text-ink">{project.title}</h1>
          <p className="text-muted">
            {project.template.name} · {status}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {project.editable ? (
            <Link href={`/editor/${project.id}`} className="btn btn-primary">
              Edit
            </Link>
          ) : null}
          {access.state !== "lifetime" && access.state !== "disabled" && access.state !== "unpaid" ? (
            <Link href={`/beli/${project.template.slug}?perpanjang=${project.id}`} className="btn btn-sun">
              Perpanjang
            </Link>
          ) : null}
        </div>
      </header>

      {photos ? (
        <p role="status" className="rounded-2xl border border-sun bg-sun/20 px-4 py-3 text-ink">
          {photos.kind === "scheduled"
            ? `Foto di projek ini dihapus permanen mulai ${formatDateWib(photos.at)} bila tidak diperpanjang.`
            : photos.kind === "purged"
              ? `Foto di projek ini sudah dihapus ${formatDateWib(photos.at)}. Teks, link, dan QR masih tersimpan. Perpanjang untuk mengunggah foto lagi.`
              : "Foto di projek ini sudah dihapus saat masa aktifnya habis. Unggah foto lagi di editor, lalu klik Publish supaya link kado bisa dibuka."}
        </p>
      ) : null}

      <section className="card grid grid-cols-[minmax(0,1fr)] gap-3 p-5">
        <h2 className="font-heading text-xl font-extrabold">Link kado</h2>
        {url ? (
          <>
            <div className="flex items-center gap-2 rounded-2xl bg-lavender/50 p-2 pl-4">
              <span className="min-w-0 flex-1 truncate font-mono text-sm font-semibold text-ink">{url}</span>
              <CopyButton text={url} />
              <a href={`/${project.slug}`} target="_blank" rel="noopener" className="btn btn-outline px-3 py-1.5 text-sm">
                Buka
              </a>
            </div>
            {project.lastPublishedAt ? <p className="text-xs text-muted">Terakhir publish {formatDateTimeWib(project.lastPublishedAt)} WIB. Link bisa diganti saat Publish di editor.</p> : null}
            {history?.length ? (
              <p className="text-xs text-muted">
                Link lama yang tetap dialihkan: {history.map((h) => `/${h.old_slug}`).join(", ")}
              </p>
            ) : null}
          </>
        ) : (
          <p className="text-muted">Belum publish. Klik Publish di editor untuk mendapatkan link &amp; QR.</p>
        )}
      </section>

      {isBooth ? (
        <BoothStrips
          projectId={project.id}
          receiver={receiver}
          strips={strips.map((st) => ({ ...st, createdLabel: formatDateTimeWib(st.createdAt) }))}
        />
      ) : null}

      {responseKinds.length ? (
        <JanjiResponses invite={!responseKinds.includes("wish")} projectId={project.id} receiver={receiver} items={janji.map((x) => ({ ...x, createdLabel: formatDateTimeWib(x.createdAt) }))} />
      ) : null}

      {url ? (
        <section className="card grid gap-4 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-heading text-xl font-extrabold">Pengunjung</h2>
            <p className="text-sm text-muted">
              Hari ini <b className="text-ink">{sum(1)}</b> · 7 hari <b className="text-ink">{sum(7)}</b> · 30 hari <b className="text-ink">{sum(30)}</b>
            </p>
          </div>
          <div className="flex h-28 items-end gap-1.5" role="img" aria-label="Grafik pengunjung 14 hari terakhir">
            {days.map((d) => {
              const v = byDay.get(d) ?? 0;
              return (
                <div key={d} className="flex flex-1 flex-col items-center gap-1" title={`${d}: ${v}`}>
                  <div className="w-full rounded-t-md bg-primary/80" style={{ height: `${Math.max(4, (v / max) * 96)}px`, opacity: v ? 1 : 0.25 }} />
                  <span className="text-[10px] text-muted">{d.slice(8)}</span>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {url && project.slug ? (
        <section id="qr" className="card grid scroll-mt-24 gap-4 p-5">
          <h2 className="font-heading text-xl font-extrabold">QR</h2>
          <QrDesigner projectId={project.id} url={url} slug={project.slug} initial={parseQrConfig(extra?.qr_config)} canSave={project.editable} />
        </section>
      ) : null}
    </div>
  );
}
