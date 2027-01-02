"use client";

import { useOptimistic, useState, useTransition } from "react";
import { toast } from "@/lib/toast";
import { removeJanjiResponse } from "@/app/(app)/dashboard/projek/[projectId]/actions";

type Item = { id: string; kind: "signature" | "wish"; text: string | null; url: string | null; createdAt: string; createdLabel: string };

/** Kartu tanda tangan & harapan 2027 kiriman penerima (template Janji Tahun Baru). `invite` = undangan: tanda tangan saja. */
export function JanjiResponses({ invite = false, projectId, receiver, items }: { invite?: boolean; projectId: string; receiver: string; items: Item[] }) {
  const [saved, setSaved] = useState(items);
  // Kartu langsung hilang saat dihapus; bila server menolak, React mengembalikannya sendiri.
  const [list, hide] = useOptimistic(saved, (current, id: string) => current.filter((x) => x.id !== id));
  const [, start] = useTransition();

  const remove = (id: string) => {
    if (!window.confirm("Hapus kiriman ini? Tindakan ini tidak bisa dibatalkan.")) return;
    start(async () => {
      hide(id);
      const r = await removeJanjiResponse({ projectId, responseId: id }).catch(() => ({ ok: false as const, error: "Gagal menghapus. Periksa koneksi lalu coba lagi." }));
      if (!r.ok) return toast(r.error, "error");
      toast("Kiriman dihapus.");
      start(() => setSaved((current) => current.filter((x) => x.id !== id)));
    });
  };

  const signatures = list.filter((x) => x.kind === "signature");
  const wishes = list.filter((x) => x.kind === "wish");

  return (
    <section className="card grid gap-5 p-5">
      <div>
        <h2 className="font-heading text-xl font-extrabold">{invite ? "Undangan disetujui" : "Tanda tangan & harapan 2027"}</h2>
        <p className="text-sm text-muted">Kiriman {receiver} dari kadomu. Link gambar berlaku 10 menit; muat ulang halaman bila kedaluwarsa.</p>
      </div>

      <div className="grid gap-2">
        <h3 className="text-sm font-extrabold">Tanda tangan</h3>
        {signatures.length ? (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {signatures.map((s) => (
              <li key={s.id} className="grid gap-2">
                {s.url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- signed URL privat, tidak lewat optimizer
                  <img src={s.url} alt={`Tanda tangan ${receiver}, ${s.createdLabel}`} className="aspect-[5/2] w-full rounded-xl bg-white object-contain p-2 ring-1 ring-lavender" loading="lazy" />
                ) : null}
                <span className="text-xs text-muted">{s.createdLabel}</span>
                <div className="flex gap-2">
                  {s.url ? (
                    <a href={s.url} download={`tanda-tangan-${s.createdAt.slice(0, 10)}.png`} className="btn btn-primary px-3 py-1.5 text-xs">
                      Unduh
                    </a>
                  ) : null}
                  <button type="button" className="btn btn-outline px-3 py-1.5 text-xs" onClick={() => remove(s.id)}>
                    Hapus
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Belum ada. Tanda tangan muncul setelah {receiver} menandatangani {invite ? "undangan makan malam" : "surat"}.</p>
        )}
      </div>

      {invite ? null : (
        <div className="grid gap-2">
          <h3 className="text-sm font-extrabold">Harapan 2027</h3>
          {wishes.length ? (
            <ul className="grid gap-3">
              {wishes.map((w) => (
                <li key={w.id} className="grid gap-2 rounded-2xl border-2 border-lavender bg-white/70 p-4">
                  {/* Teks biasa (React meng-escape); tidak pernah dirender sebagai HTML. */}
                  <p className="whitespace-pre-wrap break-words">{w.text}</p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted">{w.createdLabel}</span>
                    <button type="button" className="btn btn-outline px-3 py-1.5 text-xs" onClick={() => remove(w.id)}>
                      Hapus
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Belum ada. Harapan muncul setelah {receiver} menuliskannya di akhir kado.</p>
          )}
        </div>
      )}
    </section>
  );
}
