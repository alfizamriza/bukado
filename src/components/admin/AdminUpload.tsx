"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "@/lib/toast";
import { LoadingButton } from "@/components/ui/LoadingButton";
import { compressImage } from "@/lib/image-compress";
import { usePickedImage } from "./CatalogPreview";

/**
 * Upload file admin ke /api/admin/upload, lalu muat ulang data halaman.
 * Thumbnail dikompres dulu di browser (1200×1600, WebP kualitas tinggi).
 */
export function AdminUpload({
  kind,
  accept,
  fields,
  extra,
  label = "Upload",
}: {
  kind: "thumbnail" | "music";
  accept: string;
  fields?: Record<string, string>;
  extra?: ReactNode;
  label?: string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const picked = usePickedImage();
  const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false });

  return (
    <form
      ref={formRef}
      className="grid min-w-0 gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("kind", kind);
        for (const [k, v] of Object.entries(fields ?? {})) fd.set(k, v);
        setState({ busy: true });
        try {
          const file = fd.get("file");
          if (kind === "thumbnail" && file instanceof File && file.size > 0) {
            // Gagal dikompres (format tak dikenal browser) → kirim asli; server yang memutuskan.
            const small = await compressImage(file, { maxWidth: 1200, maxHeight: 1600 }).catch(() => file);
            fd.set("file", small, small.name);
          }
          const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          if (!res.ok) return setState({ busy: false, error: body.error ?? "Upload gagal." });
          formRef.current?.reset();
          setState({ busy: false });
          toast("File berhasil diupload.");
          router.refresh();
        } catch {
          setState({ busy: false, error: "Upload gagal. Periksa koneksi." });
        }
      }}
    >
      {extra}
      <div className="flex flex-wrap items-center gap-2">
        <input type="file" name="file" accept={accept} required onChange={(e) => picked?.pick(e.target.files?.[0] ?? null)} className="w-full min-w-0 text-xs file:mr-2 file:rounded-full file:border-0 file:bg-lavender file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-ink" />
        <LoadingButton type="submit" className="btn btn-outline px-3 py-1.5 text-sm" pending={state.busy} pendingText="Mengupload…">
          {label}
        </LoadingButton>
        {state.error ? (
          <span role="alert" className="text-sm font-medium text-accent-600">
            {state.error}
          </span>
        ) : null}
      </div>
    </form>
  );
}
