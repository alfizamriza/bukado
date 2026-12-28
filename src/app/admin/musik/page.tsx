import type { Metadata } from "next";
import { AdminForm } from "@/components/admin/AdminForm";
import { AdminUpload } from "@/components/admin/AdminUpload";
import { SortableList } from "@/components/admin/SortableList";
import { AdminHeader, Pill } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { storagePublicUrl } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { deleteMusic, updateMusic } from "../_actions/music";

export const metadata: Metadata = { title: "Musik · Admin" };

export default async function AdminMusicPage() {
  await requireAdmin("/admin/musik");
  const supabase = await createClient();
  const { data: tracks } = await supabase.from("music_tracks").select("*").order("sort_order").order("title");

  return (
    <div className="grid gap-4">
      <AdminHeader title="Musik latar" desc="Lagu yang bisa dipilih user di editor. Pastikan kamu punya hak memakai lagunya (bebas royalti / berlisensi)." />

      <section className="card p-4">
        <h2 className="mb-3 font-heading text-lg font-extrabold">Upload lagu (MP3, maks. 10 MB)</h2>
        <AdminUpload
          kind="music"
          accept="audio/mpeg,.mp3"
          label="Upload"
          extra={
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-bold text-muted">
                Judul
                <input name="title" required maxLength={80} className="field" />
              </label>
              <label className="grid gap-1 text-xs font-bold text-muted">
                Artis (opsional)
                <input name="artist" maxLength={80} className="field" />
              </label>
            </div>
          }
        />
      </section>

      <SortableList
        table="music_tracks"
        items={(tracks ?? []).map((t) => ({
          id: t.id,
          label: t.title,
          content: (
              <section className="card grid gap-3 p-4">
                <div className="flex flex-wrap items-center gap-2 pr-12">
                  <h2 className="font-heading text-lg font-extrabold">{t.title}</h2>
                  {t.artist ? <span className="text-sm text-muted">{t.artist}</span> : null}
                  {t.is_active ? <Pill className="bg-emerald-100 text-emerald-900">Aktif</Pill> : <Pill>Nonaktif</Pill>}
                </div>
                <audio controls preload="none" src={storagePublicUrl("music", t.file_path)} className="w-full max-w-md" />
                <details>
                  <summary className="cursor-pointer text-sm font-bold text-primary">Edit</summary>
                  <div className="mt-3 grid gap-3">
                    <AdminForm action={updateMusic} className="grid gap-3 sm:grid-cols-4">
                      <input type="hidden" name="id" value={t.id} />
                      <label className="grid gap-1 text-xs font-bold text-muted">
                        Judul
                        <input name="title" required maxLength={80} defaultValue={t.title} className="field" />
                      </label>
                      <label className="grid gap-1 text-xs font-bold text-muted">
                        Artis
                        <input name="artist" maxLength={80} defaultValue={t.artist ?? ""} className="field" />
                      </label>
                      <input type="hidden" name="sort_order" value={t.sort_order} />
                      <label className="flex items-center gap-2 self-end pb-2 text-sm font-bold">
                        <input type="checkbox" name="is_active" defaultChecked={t.is_active} className="h-4 w-4 accent-primary" /> Aktif
                      </label>
                    </AdminForm>
                    <AdminForm action={deleteMusic} submit="Hapus lagu" buttonClass="btn btn-ghost px-3 py-1.5 text-sm text-accent-600" confirm={`Hapus "${t.title}"? Kado yang memakai lagu ini akan tayang tanpa musik.`}>
                      <input type="hidden" name="id" value={t.id} />
                    </AdminForm>
                  </div>
                </details>
              </section>
          ),
        }))}
      />
      {tracks?.length ? null : <p className="text-sm text-muted">Belum ada lagu.</p>}
    </div>
  );
}
