"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { checkSlug, publishProject, type PublishActionResult } from "@/app/(app)/editor/[projectId]/actions";
import type { ProjectAccess } from "@/lib/projects/access";
import { slugify, SLUG_MAX } from "@/lib/slug";
import type { TemplateData } from "@/templates/types";

const DAY_MS = 86_400_000;
const dateFmt = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "long" });

type Props = {
  projectId: string;
  title: string;
  data: TemplateData;
  currentSlug: string | null;
  access: ProjectAccess;
  missing: number;
  onClose: () => void;
  onPublished: (result: Extract<PublishActionResult, { ok: true }>) => void;
  onFieldErrors: (errors: { path: string; message: string }[]) => void;
};

export function PublishDialog({ projectId, title, data, currentSlug, access, missing, onClose, onPublished, onFieldErrors }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [slug, setSlug] = useState(currentSlug ?? slugify(title));
  const [check, setCheck] = useState<{ slug: string; ok: boolean; error?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Extract<PublishActionResult, { ok: true }> | null>(null);
  const [publishing, startPublish] = useTransition();
  const [copied, setCopied] = useState(false);
  // Waktu dialog dibuka, untuk perkiraan tanggal berakhir (server menghitung yang pasti).
  const [openedAt] = useState(() => Date.now());

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  // Cek ketersediaan link (debounce).
  useEffect(() => {
    const value = slug.trim().toLowerCase();
    if (!value || value === currentSlug) return;
    let active = true;
    const t = setTimeout(async () => {
      const r = await checkSlug({ projectId, slug: value });
      if (active) setCheck(r.ok ? { slug: value, ok: true } : { slug: value, ok: false, error: r.error });
    }, 400);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [slug, currentSlug, projectId]);

  const value = slug.trim().toLowerCase();
  const unchanged = value === currentSlug;
  const slugState = unchanged ? { ok: true } : check?.slug === value ? check : null;
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const firstPublish = access.state === "ready";

  const publish = () => {
    setError(null);
    startPublish(async () => {
      const r = await publishProject({ projectId, title, slug: value, data });
      if (r.ok) {
        setDone(r);
        onPublished(r);
      } else {
        setError(r.error);
        if (r.errors?.length) onFieldErrors(r.errors);
      }
    });
  };

  const link = done ? `${origin}/${done.slug}` : "";

  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!publishing) onClose();
      }}
      className="m-auto w-[min(94vw,520px)] rounded-3xl bg-white p-6 shadow-2xl backdrop:bg-ink/60"
      aria-labelledby="publish-title"
    >
      {done ? (
        <div className="grid gap-4 text-center">
          <p className="text-5xl" aria-hidden="true">
            🎉
          </p>
          <h2 id="publish-title" className="font-heading text-2xl font-extrabold text-ink">
            {done.firstPublish ? "Kadomu sudah tayang!" : "Perubahan sudah tayang"}
          </h2>
          <p className="text-sm text-muted">
            {done.isLifetime ? "Link aktif selamanya." : done.activeUntil ? `Link aktif sampai ${dateFmt.format(new Date(done.activeUntil))}.` : null}
          </p>
          <div className="flex items-center gap-2 rounded-2xl bg-lavender/50 p-2 pl-4">
            <span className="min-w-0 flex-1 truncate text-left font-mono text-sm font-semibold text-ink">{link}</span>
            <button
              type="button"
              className="btn btn-primary px-3 py-1.5 text-sm"
              onClick={async () => {
                await navigator.clipboard.writeText(link).catch(() => undefined);
                setCopied(true);
              }}
            >
              {copied ? "Tersalin ✓" : "Salin"}
            </button>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <a href={`/${done.slug}`} target="_blank" rel="noopener" className="btn btn-outline">
              Buka link
            </a>
            <Link href={`/dashboard/projek/${projectId}#qr`} className="btn btn-sun">
              Buat QR
            </Link>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Lanjut edit
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4">
          <h2 id="publish-title" className="font-heading text-2xl font-extrabold text-ink">
            Publish
          </h2>

          {missing > 0 ? (
            <p className="rounded-2xl bg-accent/10 px-4 py-3 text-sm text-ink" role="alert">
              {missing} isian wajib belum lengkap. Tutup dialog ini dan lengkapi isian bertanda merah.
            </p>
          ) : null}

          <div className="grid gap-1.5">
            <label htmlFor="publish-slug" className="text-sm font-bold text-ink">
              Link kado
            </label>
            <div className="flex items-center overflow-hidden rounded-2xl border-2 border-lavender bg-white focus-within:border-primary">
              <span className="shrink-0 pl-3 text-sm text-muted">{origin.replace(/^https?:\/\//, "")}/</span>
              <input
                id="publish-slug"
                className="min-w-0 flex-1 bg-transparent py-2.5 pr-3 font-semibold text-ink outline-none"
                value={slug}
                maxLength={SLUG_MAX}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-{2,}/g, "-"))}
                aria-describedby="publish-slug-hint"
              />
            </div>
            <p id="publish-slug-hint" className={`text-xs ${slugState && !slugState.ok ? "font-medium text-accent-600" : "text-muted"}`} role="status">
              {unchanged
                ? "Link saat ini."
                : !slugState
                  ? "Memeriksa…"
                  : slugState.ok
                    ? currentSlug
                      ? `Tersedia ✓ Link lama /${currentSlug} tetap dialihkan ke link baru.`
                      : "Tersedia ✓"
                    : (slugState as { error?: string }).error}
            </p>
          </div>

          <div className="rounded-2xl bg-sun/20 px-4 py-3 text-sm text-ink">
            {firstPublish && access.state === "ready" ? (
              <p>
                Ini publish pertama. Masa aktif <b>{access.pendingDays} hari</b> mulai sekarang, sampai{" "}
                <b>{dateFmt.format(new Date(openedAt + access.pendingDays * DAY_MS))}</b>.
              </p>
            ) : access.state === "lifetime" ? (
              <p>Paket Selamanya: link tidak punya tanggal berakhir.</p>
            ) : access.state === "active" ? (
              <p>Masa aktif tidak berubah (sampai {dateFmt.format(new Date(access.activeUntil))}). Isi link diperbarui.</p>
            ) : null}
            <p className="mt-1 text-muted">Setelah publish kamu tetap bisa mengedit dan publish ulang kapan saja.</p>
          </div>

          {error ? (
            <p className="text-sm font-medium text-accent-600" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={publishing}>
              Batal
            </button>
            <button type="button" className="btn btn-primary" onClick={publish} disabled={publishing || missing > 0 || !slugState?.ok}>
              {publishing ? "Mempublish…" : firstPublish ? "Publish sekarang" : "Publish perubahan"}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
