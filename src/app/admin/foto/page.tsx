import type { Metadata } from "next";
import { AdminHeader, Pill, Table } from "@/components/admin/ui";
import { emailsFor } from "@/lib/admin/server";
import { requireAdmin } from "@/lib/auth";
import { photoPurgeEnv, smtpEnv } from "@/lib/env.server";
import { formatDateWib, requestTimeMs } from "@/lib/format";
import { isPurgeDue } from "@/lib/projects/purge";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Hapus foto · Admin" };

const SHOWN = 100;
const megabytes = (bytes: number) => `${(bytes / 1_048_576).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`;

export default async function AdminPhotosPage() {
  await requireAdmin("/admin/foto");
  const now = requestTimeMs();
  const { secret, enabled } = photoPurgeEnv();
  const emailOn = smtpEnv() !== null;
  const { data, error } = await createAdminClient().rpc("list_media_purge", { p_limit: 1000 });
  const rows = data ?? [];
  const due = rows.filter((r) => isPurgeDue(r, now, emailOn));
  const shown = rows.slice(0, SHOWN);
  const emails = await emailsFor(shown.map((r) => r.user_id));

  return (
    <div>
      <AdminHeader title="Hapus foto" desc="Projek yang masa aktifnya berakhir dan fotonya masih tersimpan. Diperiksa otomatis sekali sehari." />

      {error ? (
        <p className="card p-5 text-ink">Daftar belum bisa dibaca. Jalankan migrasi 20261231000014_hapus_foto_otomatis.sql di Supabase.</p>
      ) : (
        <>
          <div className="card mb-4 grid gap-2 p-5 text-sm text-ink">
            <p>
              <Pill className={enabled && secret ? "bg-emerald-100 text-emerald-900" : "bg-sun/30 text-ink"}>
                {!secret ? "Jadwal belum aktif" : enabled ? "Penghapusan aktif" : "Hanya mencatat"}
              </Pill>
            </p>
            <p>
              {!secret
                ? "Isi CRON_SECRET di Vercel supaya jadwal harian berjalan."
                : enabled
                  ? "Foto projek berstatus “Siap dihapus” dibuang permanen pada jadwal berikutnya."
                  : "Belum ada foto yang dihapus. Setelah daftar di bawah diperiksa, isi PHOTO_PURGE_ENABLED=true di Vercel lalu redeploy."}
            </p>
            <p>{emailOn ? "Pemilik diberi tahu lewat email paling sedikit 3 hari sebelumnya." : "SMTP belum diisi, jadi pemilik hanya melihat tanggalnya di dashboard."}</p>
            <p>
              Siap dihapus: <b>{due.length} projek</b>, {megabytes(due.reduce((n, r) => n + r.bytes, 0))}
              {rows.length > SHOWN ? `. Menampilkan ${SHOWN} dari ${rows.length} projek.` : "."}
            </p>
          </div>

          <Table head={["Projek", "Pemilik", "Berakhir", "Foto dihapus mulai", "File", "Status"]} empty={!shown.length}>
            {shown.map((r) => (
              <tr key={r.project_id} className="align-top">
                <td className="px-4 py-3 font-bold text-ink">{r.title}</td>
                <td className="px-4 py-3">{emails.get(r.user_id)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDateWib(r.expired_at)}</td>
                <td className="whitespace-nowrap px-4 py-3">{formatDateWib(r.purge_at)}</td>
                <td className="whitespace-nowrap px-4 py-3">
                  {r.files} · {megabytes(r.bytes)}
                </td>
                <td className="px-4 py-3">
                  {r.awaiting_payment ? (
                    <Pill>Menunggu pembayaran</Pill>
                  ) : isPurgeDue(r, now, emailOn) ? (
                    <Pill className="bg-accent/20 text-ink">Siap dihapus</Pill>
                  ) : emailOn && !r.notice_at ? (
                    <Pill>Menunggu email</Pill>
                  ) : (
                    <Pill>Masih disimpan</Pill>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        </>
      )}
    </div>
  );
}
