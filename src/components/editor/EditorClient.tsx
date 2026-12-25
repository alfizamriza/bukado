"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { saveDraft } from "@/app/(app)/editor/[projectId]/actions";
import { getTemplateDefinition } from "@/templates/registry";
import type { SectionValue, TemplateData } from "@/templates/types";
import { validateTemplateData } from "@/templates/validate";
import { FieldInput, type ErrorMap } from "./fields";
import { PREVIEW_MESSAGE, PREVIEW_READY, type PreviewMessage } from "./preview-protocol";
import { PublishDialog } from "./PublishDialog";
import { SpotifyInput } from "./SpotifyInput";
import type { ProjectAccess } from "@/lib/projects/access";

export type MusicChoice = { id: string; title: string; artist: string | null; url: string };

type SaveState = "saved" | "dirty" | "saving" | "error";

const AUTOSAVE_MS = 1200;

export function EditorClient({
  projectId,
  componentKey,
  initialTitle,
  initialData,
  music,
  initialSlug,
  initialAccess,
  initialPublished,
  spotifySearch = false,
}: {
  projectId: string;
  componentKey: string;
  initialTitle: string;
  initialData: TemplateData;
  music: MusicChoice[];
  initialSlug: string | null;
  initialAccess: ProjectAccess;
  initialPublished: TemplateData | null;
  /** Fitur cari lagu Spotify aktif (SPOTIFY_CLIENT_ID/SECRET diisi). */
  spotifySearch?: boolean;
}) {
  const def = getTemplateDefinition(componentKey)!;
  const [title, setTitle] = useState(initialTitle);
  const [data, setData] = useState(initialData);
  const [save, setSave] = useState<{ state: SaveState; message?: string }>({ state: "saved" });
  const [serverErrors, setServerErrors] = useState<ErrorMap>({});
  const [open, setOpen] = useState<string | null>(def.schema.sections[0]?.id ?? null);
  const [showPreview, setShowPreview] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [live, setLive] = useState({ slug: initialSlug, access: initialAccess, published: initialPublished });
  const unpublished = useMemo(() => live.published === null || JSON.stringify(live.published) !== JSON.stringify(data), [live.published, data]);
  const version = useRef(0);
  const iframe = useRef<HTMLIFrameElement>(null);
  const uploadUrl = `/api/projects/${projectId}/images`;
  const musicUrl = music.find((m) => m.id === data.theme.music)?.url ?? null;

  // Validasi draf di klien untuk pesan per field (server tetap memvalidasi ulang).
  const clientErrors = useMemo<ErrorMap>(() => {
    const r = validateTemplateData(def, data, { draft: true });
    return r.ok ? {} : Object.fromEntries(r.errors.map((e) => [e.path, e.message]));
  }, [def, data]);
  const errors = { ...serverErrors, ...clientErrors };

  // Isian wajib yang belum lengkap (dicek penuh saat publish di tahap 6).
  const missing = useMemo(() => {
    const r = validateTemplateData(def, data);
    return r.ok ? 0 : r.errors.length;
  }, [def, data]);

  const markDirty = () => {
    version.current += 1;
    setSave({ state: "dirty" });
  };

  const updateSection = (id: string, patch: Partial<SectionValue>) => {
    setData((d) => ({ ...d, sections: { ...d.sections, [id]: { ...d.sections[id]!, ...patch } } }));
    markDirty();
  };
  const updateTheme = (patch: Partial<TemplateData["theme"]>) => {
    setData((d) => ({ ...d, theme: { ...d.theme, ...patch } }));
    markDirty();
  };

  const doSave = useCallback(async () => {
    const v = version.current;
    setSave({ state: "saving" });
    const res = await saveDraft({ projectId, title, data });
    if (v !== version.current) return; // ada perubahan baru; autosave berikutnya menyimpan
    if (res.ok) {
      setServerErrors({});
      setSave({ state: "saved" });
    } else {
      setServerErrors(Object.fromEntries((res.errors ?? []).map((e) => [e.path, e.message])));
      setSave({ state: "error", message: res.error });
    }
  }, [projectId, title, data]);

  // Autosave (debounce).
  useEffect(() => {
    if (save.state !== "dirty") return;
    if (Object.keys(clientErrors).length || !title.trim()) return; // tunggu sampai valid
    const t = setTimeout(doSave, AUTOSAVE_MS);
    return () => clearTimeout(t);
  }, [save.state, doSave, clientErrors, title]);

  // Peringatan saat menutup tab dengan perubahan belum tersimpan.
  useEffect(() => {
    if (save.state === "saved") return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [save.state]);

  // Kirim data terbaru ke iframe pratinjau.
  const postPreview = useCallback(() => {
    const msg: PreviewMessage = { type: PREVIEW_MESSAGE, data, musicUrl };
    iframe.current?.contentWindow?.postMessage(msg, window.location.origin);
  }, [data, musicUrl]);
  useEffect(postPreview, [postPreview]);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.source === iframe.current?.contentWindow && e.data?.type === PREVIEW_READY) postPreview();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [postPreview]);

  const pendingInvalid = save.state === "dirty" && (Object.keys(clientErrors).length > 0 || !title.trim());
  const status =
    save.state === "saving"
      ? { text: "Menyimpan…", tone: "text-muted" }
      : save.state === "saved"
        ? { text: "Tersimpan ✓", tone: "text-emerald-700" }
        : save.state === "error"
          ? { text: save.message ?? "Gagal menyimpan", tone: "text-accent-600" }
          : pendingInvalid
            ? { text: "Perbaiki isian bertanda merah agar tersimpan", tone: "text-accent-600" }
            : { text: "Belum tersimpan…", tone: "text-muted" };

  return (
    <div className="grid gap-6">
      {/* Bilah atas */}
      <div className="card z-30 lg:sticky lg:top-[72px] flex flex-wrap items-center gap-3 p-3 sm:p-4">
        <Link href="/dashboard" className="text-sm font-semibold text-primary hover:underline">
          ← Dashboard
        </Link>
        <label className="sr-only" htmlFor="project-title">
          Nama projek
        </label>
        <input
          id="project-title"
          className="field min-w-0 flex-1 basis-48 font-heading text-lg font-extrabold"
          value={title}
          maxLength={80}
          onChange={(e) => {
            setTitle(e.target.value);
            markDirty();
          }}
          aria-invalid={!title.trim() ? true : undefined}
        />
        <p className={`text-sm font-semibold ${status.tone}`} role="status" aria-live="polite">
          {status.text}
        </p>
        {save.state === "error" ? (
          <button type="button" className="btn btn-outline px-3 py-1.5 text-sm" onClick={doSave}>
            Coba lagi
          </button>
        ) : null}
        <button type="button" className="btn btn-outline px-3 py-1.5 text-sm lg:hidden" onClick={() => setShowPreview((s) => !s)} aria-expanded={showPreview}>
          {showPreview ? "Tutup pratinjau" : "Pratinjau"}
        </button>
        <button type="button" className="btn btn-primary px-4 py-2 text-sm" onClick={() => setPublishOpen(true)} disabled={!title.trim() || (!unpublished && live.slug !== null)}>
          {live.slug ? "Publish perubahan" : "Publish"}
        </button>
        {live.slug ? (
          <p className="basis-full text-xs text-muted">
            Tayang di{" "}
            <a href={`/${live.slug}`} target="_blank" rel="noopener" className="font-semibold text-primary hover:underline">
              /{live.slug}
            </a>
            {unpublished ? <span className="ml-2 rounded-full bg-sun/40 px-2 py-0.5 font-bold text-ink">ada perubahan belum dipublish</span> : " · semua perubahan sudah tayang"}
            {" · "}
            <Link href={`/dashboard/projek/${projectId}`} className="font-semibold text-primary hover:underline">
              Link, QR & statistik
            </Link>
          </p>
        ) : null}
      </div>

      {publishOpen ? (
        <PublishDialog
          projectId={projectId}
          title={title}
          data={data}
          currentSlug={live.slug}
          access={live.access}
          missing={missing}
          onClose={() => setPublishOpen(false)}
          onFieldErrors={(errs) => setServerErrors(Object.fromEntries(errs.map((e) => [e.path, e.message])))}
          onPublished={(r) => {
            version.current += 1;
            setSave({ state: "saved" });
            setLive({
              slug: r.slug,
              published: data,
              access: r.isLifetime ? { state: "lifetime" } : r.activeUntil ? { state: "active", activeUntil: r.activeUntil, autoStarted: false } : live.access,
            });
          }}
        />
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* Form */}
        <div className={`grid gap-4 ${showPreview ? "hidden lg:grid" : ""}`}>
          {missing > 0 ? (
            <p className="rounded-2xl bg-sun/25 px-4 py-3 text-sm text-ink">
              {missing} isian wajib belum lengkap. Draf tetap tersimpan; lengkapi sebelum publish.
            </p>
          ) : null}

          <section className="card grid gap-4 p-5">
            <h2 className="font-heading text-xl font-extrabold">Tampilan</h2>
            <div className="grid gap-2">
              <p className="text-sm font-bold text-ink">Warna</p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Pilihan warna">
                {def.theme.palettes.map((p) => {
                  const active = data.theme.palette === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => updateTheme({ palette: p.id })}
                      className={`flex items-center gap-2 rounded-full border-2 py-1.5 pl-1.5 pr-3 text-sm font-bold ${active ? "border-primary bg-lavender/60" : "border-lavender bg-white"}`}
                    >
                      <span className="flex overflow-hidden rounded-full ring-1 ring-black/10" aria-hidden="true">
                        {[p.colors.bg, p.colors.primary, p.colors.accent].map((c) => (
                          <span key={c} className="h-6 w-4" style={{ background: c }} />
                        ))}
                      </span>
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <label htmlFor="theme-font" className="text-sm font-bold text-ink">
                  Huruf
                </label>
                <select id="theme-font" className="field" value={data.theme.font} onChange={(e) => updateTheme({ font: e.target.value })}>
                  {def.theme.fonts.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              {def.music ? (
                <div className="grid gap-3 sm:col-span-2">
                  <div className="grid gap-1.5">
                    <label htmlFor="theme-music" className="text-sm font-bold text-ink">
                      Musik latar (pustaka Bukado)
                    </label>
                    <select id="theme-music" className="field" value={data.theme.music ?? ""} onChange={(e) => updateTheme({ music: e.target.value || null, spotify: null })}>
                      <option value="">Tanpa musik pustaka</option>
                      {music.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title}
                          {m.artist ? ` — ${m.artist}` : ""}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-muted">Diputar otomatis setelah kado dibuka.</p>
                  </div>
                  <div className="grid gap-1.5">
                    <p className="text-sm font-bold text-ink">atau lagu dari Spotify</p>
                    <SpotifyInput searchEnabled={spotifySearch} value={data.theme.spotify ?? null} onChange={(id) => updateTheme(id ? { spotify: id, music: null } : { spotify: null })} />
                  </div>
                </div>
              ) : null}
            </div>
          </section>

          {def.schema.sections.map((section) => {
            const value = data.sections[section.id]!;
            const isOpen = open === section.id;
            const sectionErrors = Object.keys(errors).some((k) => k.startsWith(`sections.${section.id}.`));
            return (
              <section key={section.id} className={`card overflow-hidden ${value.visible ? "" : "opacity-70"}`}>
                <div className="flex items-center gap-3 p-4 sm:px-5">
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    aria-expanded={isOpen}
                    aria-controls={`sec-${section.id}`}
                    onClick={() => setOpen(isOpen ? null : section.id)}
                  >
                    <span className={`text-primary transition-transform ${isOpen ? "rotate-90" : ""}`} aria-hidden="true">
                      ▶
                    </span>
                    <span className="truncate font-heading text-lg font-extrabold text-ink">{section.label}</span>
                    {sectionErrors ? <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent-600" aria-label="ada isian yang perlu diperbaiki" /> : null}
                    {!value.visible ? <span className="shrink-0 rounded-full bg-lavender px-2 py-0.5 text-xs font-bold text-muted">disembunyikan</span> : null}
                  </button>
                  {section.toggleable ? (
                    <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-bold text-muted">
                      <span className="hidden sm:inline">Tampilkan</span>
                      <input
                        type="checkbox"
                        role="switch"
                        className="peer sr-only"
                        checked={value.visible}
                        onChange={(e) => updateSection(section.id, { visible: e.target.checked })}
                        aria-label={`Tampilkan bagian ${section.label}`}
                      />
                      <span className="relative h-6 w-11 rounded-full bg-lavender transition peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
                    </label>
                  ) : null}
                </div>
                {isOpen ? (
                  <div id={`sec-${section.id}`} className="grid gap-4 border-t-2 border-lavender/60 p-4 sm:p-5">
                    {section.description ? <p className="text-sm text-muted">{section.description}</p> : null}
                    {section.fields.map((field) => (
                      <FieldInput
                        key={field.key}
                        field={field}
                        value={value[field.key]}
                        idPrefix={`f-${section.id}`}
                        path={`sections.${section.id}.${field.key}`}
                        errors={errors}
                        uploadUrl={uploadUrl}
                        onChange={(v) => updateSection(section.id, { [field.key]: v })}
                      />
                    ))}
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>

        {/* Pratinjau (bingkai HP) */}
        <div className={`lg:sticky lg:top-40 ${showPreview ? "" : "hidden lg:block"}`}>
          <div className="mx-auto w-full max-w-[400px] rounded-[2.5rem] bg-ink p-3 shadow-2xl">
            <iframe
              ref={iframe}
              src={`/pratinjau/${projectId}`}
              title="Pratinjau"
              className="h-[min(calc(100vh-13rem),760px)] w-full rounded-[2rem] bg-white"
              onLoad={postPreview}
            />
          </div>
          <p className="mt-2 text-center text-xs text-muted">Pratinjau draf · belum terlihat publik</p>
        </div>
      </div>
    </div>
  );
}
