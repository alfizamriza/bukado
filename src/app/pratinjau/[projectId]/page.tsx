import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { listMusic, loadOwnProject } from "@/lib/projects/server";
import { templateFontVariables } from "@/templates/fonts";
import { PreviewClient } from "./PreviewClient";

export const metadata: Metadata = { title: "Pratinjau", robots: { index: false } };

/**
 * Pratinjau draf di dalam iframe editor. Dipisah ke halaman sendiri supaya
 * template dirender dengan lebar layar HP yang sebenarnya (breakpoint CSS
 * dan elemen `fixed` tidak bocor ke halaman editor).
 */
export default function PreviewPage({ params }: PageProps<"/pratinjau/[projectId]">) {
  return (
    <Suspense fallback={<div className="min-h-screen animate-pulse bg-lavender/40" aria-hidden="true" />}>
      <Preview params={params} />
    </Suspense>
  );
}

async function Preview({ params }: Pick<PageProps<"/pratinjau/[projectId]">, "params">) {
  const { projectId } = await params;
  await requireUser(`/pratinjau/${projectId}`);
  const project = await loadOwnProject(projectId);
  if (!project) notFound();
  const music = project.def.music && project.data.theme.music ? await listMusic() : [];
  const musicUrl = music.find((m) => m.id === project.data.theme.music)?.url ?? null;

  return (
    <div className={`kado-pelanggan ${templateFontVariables}`}>
      <PreviewClient componentKey={project.template.componentKey} initialData={project.data} initialMusicUrl={musicUrl} />
    </div>
  );
}
