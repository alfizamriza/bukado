"use client";

import { useState, useTransition } from "react";
import { removeBoothStrip } from "@/app/(app)/dashboard/projek/[projectId]/actions";

type Strip = { id: string; url: string; createdAt: string; createdLabel: string };

/** Kartu strip photobooth kiriman penerima (template Photobooth Ulang Tahun). */
export function BoothStrips({ projectId, receiver, strips }: { projectId: string; receiver: string; strips: Strip[] }) {
  const [items, setItems] = useState(strips);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const remove = (id: string) => {
    if (!window.confirm("Hapus strip ini? Tindakan ini tidak bisa dibatalkan.")) return;
    start(async () => {
      const r = await removeBoothStrip({ projectId, stripId: id });
      if (r.ok) {
        setItems((list) => list.filter((s) => s.id !== id));
        setError(null);
      } else setError(r.error);
    });
  };

  return (
    <section className="card grid gap-4 p-5">
      <div>
        <h2 className="font-heading text-xl font-extrabold">Strip photobooth</h2>
        <p className="text-sm text-muted">Foto bersama yang dikirim {receiver} dari kadomu. Link unduhan berlaku 10 menit; muat ulang halaman bila kedaluwarsa.</p>
      </div>
      {error ? (
        <p className="text-sm font-medium text-accent-600" role="alert">
          {error}
        </p>
      ) : null}
      {items.length ? (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {items.map((s) => (
            <li key={s.id} className="grid gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- signed URL privat, tidak lewat optimizer */}
              <img src={s.url} alt={`Strip photobooth ${s.createdLabel}`} className="aspect-[1/3] w-full rounded-xl object-cover ring-1 ring-lavender" loading="lazy" />
              <span className="text-xs text-muted">{s.createdLabel}</span>
              <div className="flex gap-2">
                <a href={s.url} download={`strip-photobooth-${s.createdAt.slice(0, 10)}.jpg`} className="btn btn-primary px-3 py-1.5 text-xs">
                  Unduh
                </a>
                <button type="button" className="btn btn-outline px-3 py-1.5 text-xs" disabled={pending} onClick={() => remove(s.id)}>
                  Hapus
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Belum ada strip. Strip muncul setelah {receiver} berfoto.</p>
      )}
    </section>
  );
}
