import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { EditorClient } from "@/components/editor/EditorClient";
import { requireUser } from "@/lib/auth";
import { formatDateWib } from "@/lib/format";
import { listMusic, loadOwnProject } from "@/lib/projects/server";
import { isSpotifySearchConfigured } from "@/lib/spotify-api";

export const metadata: Metadata = { title: "Editor", robots: { index: false } };

export default function EditorPage({ params }: PageProps<"/editor/[projectId]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[70vh] rounded-3xl" />}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: Pick<PageProps<"/editor/[projectId]">, "params">) {
  const { projectId } = await params;
  await requireUser(`/editor/${projectId}`);
  const project = await loadOwnProject(projectId);
  if (!project) notFound();

  if (!project.editable) {
    const { access } = project;
    const message =
      access.state === "unpaid"
        ? "Projek ini belum dibayar. Selesaikan pembayaran untuk membuka editor."
        : access.state === "expired"
          ? `Masa aktif berakhir ${formatDateWib(access.activeUntil)}. Perpanjang untuk mengedit lagi.`
          : "Projek ini dinonaktifkan oleh admin.";
    return (
      <div className="card mx-auto grid max-w-lg gap-4 p-8 text-center">
        <h1 className="text-2xl font-extrabold">{project.title}</h1>
        <p className="text-muted">{message}</p>
        <div className="flex justify-center gap-2">
          <Link href="/dashboard" className="btn btn-outline">
            Dashboard
          </Link>
          {access.state === "unpaid" ? (
            <Link href="/dashboard/pembayaran" className="btn btn-primary">
              Riwayat pembayaran
            </Link>
          ) : null}
        </div>
      </div>
    );
  }

  const music = project.def.music ? await listMusic() : [];
  return (
    <EditorClient
      projectId={project.id}
      componentKey={project.template.componentKey}
      initialTitle={project.title}
      initialData={project.data}
      music={music}
      initialSlug={project.slug}
      initialAccess={project.access}
      initialPublished={project.publishedData}
      spotifySearch={isSpotifySearchConfigured()}
    />
  );
}
