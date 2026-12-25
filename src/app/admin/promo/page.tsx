import type { Metadata } from "next";
import { AdminForm } from "@/components/admin/AdminForm";
import { AdminHeader, Pill } from "@/components/admin/ui";
import { isoToWibLocal } from "@/lib/admin/server";
import { requireAdmin } from "@/lib/auth";
import { formatDateTimeWib, formatRupiah, requestTimeMs } from "@/lib/format";
import type { PromoCodeRow } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { deletePromo, savePromo } from "../_actions/pricing";

export const metadata: Metadata = { title: "Promo · Admin" };

function PromoFields({ p }: { p?: PromoCodeRow }) {
  return (
    <>
      {p ? <input type="hidden" name="id" value={p.id} /> : null}
      <label className="grid gap-1 text-xs font-bold text-muted">
        Kode
        <input name="code" required pattern="[A-Za-z0-9_\-]{3,30}" defaultValue={p?.code} className="field font-mono uppercase" />
      </label>
      <label className="grid gap-1 text-xs font-bold text-muted">
        Jenis
        <select name="type" defaultValue={p?.type ?? "percent"} className="field">
          <option value="percent">Persen (%)</option>
          <option value="fixed">Potongan tetap (Rp)</option>
        </select>
      </label>
      <label className="grid gap-1 text-xs font-bold text-muted">
        Nilai
        <input name="value" type="number" min={1} required defaultValue={p?.value} className="field" />
      </label>
      <label className="grid gap-1 text-xs font-bold text-muted">
        Minimal belanja (Rp)
        <input name="min_amount" type="number" min={0} defaultValue={p?.min_amount ?? 0} className="field" />
      </label>
      <label className="grid gap-1 text-xs font-bold text-muted">
        Kuota total (kosong = tanpa batas)
        <input name="max_uses" type="number" min={1} defaultValue={p?.max_uses ?? ""} className="field" />
      </label>
      <label className="grid gap-1 text-xs font-bold text-muted">
        Maks. per user
        <input name="max_uses_per_user" type="number" min={1} defaultValue={p?.max_uses_per_user ?? 1} className="field" />
      </label>
      <label className="grid gap-1 text-xs font-bold text-muted">
        Mulai (WIB, opsional)
        <input name="valid_from" type="datetime-local" defaultValue={isoToWibLocal(p?.valid_from ?? null)} className="field" />
      </label>
      <label className="grid gap-1 text-xs font-bold text-muted">
        Berakhir (WIB, opsional)
        <input name="valid_until" type="datetime-local" defaultValue={isoToWibLocal(p?.valid_until ?? null)} className="field" />
      </label>
      <label className="flex items-center gap-2 self-end pb-2 text-sm font-bold">
        <input type="checkbox" name="is_active" defaultChecked={p?.is_active ?? true} className="h-4 w-4 accent-primary" /> Aktif
      </label>
    </>
  );
}

export default async function AdminPromoPage() {
  await requireAdmin("/admin/promo");
  const supabase = await createClient();
  const { data: promos } = await supabase.from("promo_codes").select("*").order("created_at", { ascending: false });
  const now = requestTimeMs();

  return (
    <div className="grid gap-4">
      <AdminHeader title="Kode promo" desc="Pemakaian dihitung saat pembayaran lunas. Promo yang sudah dipakai tidak bisa dihapus — nonaktifkan saja." />
      {(promos ?? []).map((p) => {
        const ended = p.valid_until && Date.parse(p.valid_until) <= now;
        const full = p.max_uses !== null && p.used_count >= p.max_uses;
        return (
          <section key={p.id} className="card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-mono text-lg font-extrabold">{p.code}</h2>
              <span className="text-sm text-muted">
                {p.type === "percent" ? `${p.value}%` : formatRupiah(p.value)}
                {p.min_amount ? ` · min. ${formatRupiah(p.min_amount)}` : ""}
              </span>
              {!p.is_active ? <Pill>Nonaktif</Pill> : ended ? <Pill>Berakhir</Pill> : full ? <Pill>Kuota habis</Pill> : <Pill className="bg-emerald-100 text-emerald-900">Aktif</Pill>}
              <span className="text-xs text-muted">
                dipakai {p.used_count}
                {p.max_uses ? `/${p.max_uses}` : ""}
                {p.valid_until ? ` · sampai ${formatDateTimeWib(p.valid_until)}` : ""}
              </span>
            </div>
            <details className="mt-2">
              <summary className="cursor-pointer text-sm font-bold text-primary">Edit</summary>
              <div className="mt-3 grid gap-3">
                <AdminForm action={savePromo} className="grid gap-3 sm:grid-cols-3">
                  <PromoFields p={p} />
                </AdminForm>
                {p.used_count === 0 ? (
                  <AdminForm action={deletePromo} submit="Hapus promo" buttonClass="btn btn-ghost px-3 py-1.5 text-sm text-accent-600" confirm={`Hapus kode ${p.code}?`}>
                    <input type="hidden" name="id" value={p.id} />
                  </AdminForm>
                ) : null}
              </div>
            </details>
          </section>
        );
      })}
      <section className="card p-4">
        <h2 className="mb-3 font-heading text-lg font-extrabold">Tambah kode promo</h2>
        <AdminForm action={savePromo} submit="Tambah" resetOnSuccess className="grid gap-3 sm:grid-cols-3">
          <PromoFields />
        </AdminForm>
      </section>
    </div>
  );
}
