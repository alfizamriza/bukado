"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { TemplateCardView } from "@/components/catalog/TemplateCardView";
import { cardFromForm } from "@/lib/admin/template-preview";
import type { CardTemplate } from "@/lib/catalog";

type Picked = { url: string; savedPath: string | null };

const PickedImageContext = createContext<{ url: string | null; pick: (file: File | null) => void } | null>(null);

/** Gambar yang baru dipilih di form upload; null bila form itu tidak punya preview. */
export const usePickedImage = () => useContext(PickedImageContext);

/**
 * Menghubungkan form upload thumbnail dengan preview kartu. Gambar pilihan
 * berlaku sampai `savedPath` berganti, yaitu saat hasil upload sudah dimuat.
 */
export function PickedImageProvider({ savedPath, children }: { savedPath: string | null; children: ReactNode }) {
  const [picked, setPicked] = useState<Picked | null>(null);
  useEffect(() => () => {
    if (picked) URL.revokeObjectURL(picked.url);
  }, [picked]);

  const url = picked && picked.savedPath === savedPath ? picked.url : null;
  const pick = (file: File | null) => setPicked(file ? { url: URL.createObjectURL(file), savedPath } : null);
  return <PickedImageContext value={{ url, pick }}>{children}</PickedImageContext>;
}

/** Kartu katalog di samping form edit; mengikuti isian form sebelum disimpan. */
export function CatalogPreview({ saved, savedVisible, thumb, children }: { saved: CardTemplate; savedVisible: boolean; thumb: ReactNode; children: ReactNode }) {
  const [draft, setDraft] = useState<{ card: CardTemplate; visible: boolean } | null>(null);
  const pickedUrl = usePickedImage()?.url;
  const { card, visible } = draft ?? { card: saved, visible: savedVisible };

  return (
    <div className="mt-4 grid gap-5 xl:grid-cols-[220px_minmax(0,1fr)]">
      <div className="mx-auto w-full max-w-[220px] self-start xl:sticky xl:top-6">
        <p className="mb-5 text-xs font-bold text-muted">Preview katalog</p>
        <div inert className={visible ? undefined : "opacity-50"}>
          <TemplateCardView
            template={card}
            thumb={
              pickedUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- blob lokal yang belum diupload
                <img src={pickedUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                thumb
              )
            }
          />
        </div>
        <p className="mt-4 text-xs text-muted" aria-live="polite">
          {visible ? null : <b className="block text-accent-600">Tidak tampil di katalog.</b>}
          {pickedUrl ? <span className="block">Gambar baru belum diupload.</span> : null}
        </p>
      </div>
      <div
        className="min-w-0"
        onChange={(e) => {
          const form = (e.target as HTMLElement).closest("form");
          if (!form) return;
          const fd = new FormData(form);
          setDraft({ card: cardFromForm(fd, saved.slug, Date.now()), visible: fd.get("is_visible") === "on" });
        }}
      >
        {children}
      </div>
    </div>
  );
}
