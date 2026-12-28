import type { Metadata } from "next";
import { AdminForm } from "@/components/admin/AdminForm";
import { SortableList } from "@/components/admin/SortableList";
import { AdminHeader, Pill } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import type { PackageRow } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { deletePackage, saveCustomRules, savePackage } from "../_actions/pricing";

export const metadata: Metadata = { title: "Paket · Admin" };

function PackageFields({ p, nextOrder = 0 }: { p?: PackageRow; nextOrder?: number }) {
  return (
    <>
      {p ? <input type="hidden" name="id" value={p.id} /> : null}
      <label className="grid gap-1 text-xs font-bold text-muted">
        Nama
        <input name="name" required minLength={2} maxLength={40} defaultValue={p?.name} className="field" />
      </label>
      <label className="grid gap-1 text-xs font-bold text-muted">
        Kode
        <input name="code" required pattern="[a-z0-9]{1,20}" defaultValue={p?.code} className="field font-mono" />
      </label>
      <label className="grid gap-1 text-xs font-bold text-muted">
        Durasi (hari; kosongkan untuk Selamanya)
        <input name="duration_days" type="number" min={1} max={3650} defaultValue={p?.duration_days ?? ""} className="field" />
      </label>
      <label className="grid gap-1 text-xs font-bold text-muted">
        Diskon paket (%)
        <input name="discount_percent" type="number" min={0} max={90} defaultValue={p?.discount_percent ?? 0} className="field" />
      </label>
      {/* Urutan diatur dengan seret di daftar; nilai lama dipertahankan saat edit. */}
      <input type="hidden" name="sort_order" value={p?.sort_order ?? nextOrder} />
      <div className="flex flex-wrap items-end gap-4 pb-2">
        <label className="flex items-center gap-2 text-sm font-bold">
          <input type="checkbox" name="is_lifetime" defaultChecked={p?.is_lifetime} className="h-4 w-4 accent-primary" /> Selamanya
        </label>
        <label className="flex items-center gap-2 text-sm font-bold">
          <input type="checkbox" name="is_active" defaultChecked={p?.is_active ?? true} className="h-4 w-4 accent-primary" /> Aktif
        </label>
      </div>
    </>
  );
}

export default async function AdminPackagesPage() {
  await requireAdmin("/admin/paket");
  const supabase = await createClient();
  const [{ data: packages }, { data: rules }] = await Promise.all([
    supabase.from("packages").select("*").order("sort_order"),
    supabase.from("custom_duration_rules").select("*").eq("id", true).maybeSingle(),
  ]);

  return (
    <div className="grid gap-4">
      <AdminHeader title="Paket" desc="Harga paket = hari × harga per hari template − diskon paket. Harga Selamanya diatur per template." />
      <SortableList
        table="packages"
        items={(packages ?? []).map((p) => ({
          id: p.id,
          label: p.name,
          content: (
              <section className="card p-4">
                <div className="flex flex-wrap items-center gap-2 pr-12">
                  <h2 className="font-heading text-lg font-extrabold">{p.name}</h2>
                  <span className="text-sm text-muted">{p.is_lifetime ? "Selamanya" : `${p.duration_days} hari`}</span>
                  {p.discount_percent ? <Pill className="bg-sun/40 text-ink">−{p.discount_percent}%</Pill> : null}
                  {p.is_active ? <Pill className="bg-emerald-100 text-emerald-900">Aktif</Pill> : <Pill>Nonaktif</Pill>}
                </div>
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm font-bold text-primary">Edit</summary>
                  <div className="mt-3 grid gap-3">
                    <AdminForm action={savePackage} className="grid gap-3 sm:grid-cols-3">
                      <PackageFields p={p} />
                    </AdminForm>
                    <AdminForm action={deletePackage} submit="Hapus paket" buttonClass="btn btn-ghost px-3 py-1.5 text-sm text-accent-600" confirm={`Hapus paket "${p.name}"? Riwayat order tetap menyimpan nama paket.`}>
                      <input type="hidden" name="id" value={p.id} />
                    </AdminForm>
                  </div>
                </details>
              </section>
          ),
        }))}
      />

      <section className="card p-4">
        <h2 className="mb-3 font-heading text-lg font-extrabold">Tambah paket</h2>
        <AdminForm action={savePackage} submit="Tambah" resetOnSuccess className="grid gap-3 sm:grid-cols-3">
          <PackageFields nextOrder={Math.max(0, ...(packages ?? []).map((p) => p.sort_order)) + 1} />
        </AdminForm>
      </section>

      <section className="card p-4">
        <h2 className="font-heading text-lg font-extrabold">Durasi custom</h2>
        <p className="mb-3 text-sm text-muted">User mengisi jumlah hari sendiri.</p>
        <AdminForm action={saveCustomRules} className="grid gap-3 sm:grid-cols-4">
          <label className="grid gap-1 text-xs font-bold text-muted">
            Minimal hari
            <input name="min_days" type="number" min={1} max={3650} required defaultValue={rules?.min_days ?? 1} className="field" />
          </label>
          <label className="grid gap-1 text-xs font-bold text-muted">
            Maksimal hari (kosong = tanpa batas)
            <input name="max_days" type="number" min={1} max={3650} defaultValue={rules?.max_days ?? ""} className="field" />
          </label>
          <label className="grid gap-1 text-xs font-bold text-muted">
            Diskon (%)
            <input name="discount_percent" type="number" min={0} max={90} defaultValue={rules?.discount_percent ?? 0} className="field" />
          </label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-bold">
            <input type="checkbox" name="is_active" defaultChecked={rules?.is_active ?? true} className="h-4 w-4 accent-primary" /> Aktif
          </label>
        </AdminForm>
      </section>
    </div>
  );
}
