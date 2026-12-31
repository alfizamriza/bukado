"use client";

import { useOptimistic, useState, useTransition } from "react";
import { toast } from "@/lib/toast";
import { removeBoothStrip } from "@/app/(app)/dashboard/projek/[projectId]/actions";

type Strip = { id: string; url: string; createdAt: string; createdLabel: string };

/** Kartu strip photobooth kiriman penerima (template Photobooth Ulang Tahun). */
export function BoothStrips({ projectId, receiver, strips }: { projectId: string; receiver: string; strips: Strip[] }) {
  const [saved, setSaved] = useState(strips);
  // Kartu langsung hilang saat dihapus; bila server menolak, React mengembalikannya sendiri.
  const [items, hide] = useOptimistic(saved, (current, id: string) => current.filter((x) => x.id !== id));
  const [, start] = useTransition();

  const remove = (id: string) => {
    if (!window.confirm("Hapus strip ini? Tindakan ini tidak bisa dibatalkan.")) return;
    start(async () => {
      hide(id);
      const r = await removeBoothStrip({ projectId, stripId: id }).catch(() => ({ ok: false as const, error: "Gagal menghapus. Periksa koneksi lalu coba lagi." }));
      if (!r.ok) return toast(r.error, "error");
      toast("Strip dihapus.");
      start(() => setSaved((current) => current.filter((x) => x.id !== id)));
    });
  };

  return (
    <section className="card grid gap-4 p-5">
      <div>
        <h2 className="font-heading text-xl font-extrabold">Strip photobooth</h2>
        <p className="text-sm text-muted">Foto bersama yang dikirim {receiver} dari kadomu. Link unduhan berlaku 10 menit; muat ulang halaman bila kedaluwarsa.</p>
      </div>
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
                <button type="button" className="btn btn-outline px-3 py-1.5 text-xs" onClick={() => remove(s.id)}>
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
