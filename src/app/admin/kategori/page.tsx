import type { Metadata } from "next";
import { AdminForm } from "@/components/admin/AdminForm";
import { SortableList } from "@/components/admin/SortableList";
import { AdminHeader, Pill } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { deleteCategory, saveCategory } from "../_actions/catalog";

export const metadata: Metadata = { title: "Kategori · Admin" };

function CategoryFields({ c, nextOrder = 0 }: { nextOrder?: number; c?: { id: string; slug: string; name: string; description: string | null; sort_order: number; is_active: boolean } }) {
  return (
    <>
      {c ? <input type="hidden" name="id" value={c.id} /> : null}
      <label className="grid gap-1 text-xs font-bold text-muted">
        Nama
        <input name="name" required minLength={2} maxLength={60} defaultValue={c?.name} className="field" />
      </label>
      <label className="grid gap-1 text-xs font-bold text-muted">
        Slug
        <input name="slug" required maxLength={40} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={c?.slug} className="field font-mono" />
      </label>
      <label className="grid gap-1 text-xs font-bold text-muted sm:col-span-2">
        Deskripsi
        <input name="description" maxLength={200} defaultValue={c?.description ?? ""} className="field" />
      </label>
      {/* Urutan diatur dengan seret di daftar; nilai lama dipertahankan saat edit. */}
      <input type="hidden" name="sort_order" value={c?.sort_order ?? nextOrder} />
      <label className="flex items-center gap-2 self-end pb-2 text-sm font-bold">
        <input type="checkbox" name="is_active" defaultChecked={c?.is_active ?? true} className="h-4 w-4 accent-primary" /> Aktif
      </label>
    </>
  );
}

export default async function AdminCategoriesPage() {
  await requireAdmin("/admin/kategori");
  const supabase = await createClient();
  const [{ data: categories }, { data: templates }] = await Promise.all([
    supabase.from("categories").select("id, slug, name, description, sort_order, is_active").order("sort_order"),
    supabase.from("templates").select("category_id"),
  ]);
  const used = new Map<string, number>();
  for (const t of templates ?? []) used.set(t.category_id, (used.get(t.category_id) ?? 0) + 1);

  return (
    <div className="grid gap-4">
      <AdminHeader title="Kategori" desc="Kategori yang masih dipakai template tidak bisa dihapus." />
      <SortableList
        table="categories"
        items={(categories ?? []).map((c) => ({
          id: c.id,
          label: c.name,
          content: (
              <section className="card p-4">
                <div className="flex flex-wrap items-center gap-2 pr-12">
                  <h2 className="font-heading text-lg font-extrabold">{c.name}</h2>
                  <span className="font-mono text-xs text-muted">{c.slug}</span>
                  {c.is_active ? <Pill className="bg-emerald-100 text-emerald-900">Aktif</Pill> : <Pill>Nonaktif</Pill>}
                  <span className="text-xs text-muted">{used.get(c.id) ?? 0} template</span>
                </div>
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm font-bold text-primary">Edit</summary>
                  <div className="mt-3 grid gap-3">
                    <AdminForm action={saveCategory} className="grid gap-3 sm:grid-cols-2">
                      <CategoryFields c={c} />
                    </AdminForm>
                    {used.get(c.id) ? null : (
                      <AdminForm action={deleteCategory} submit="Hapus kategori" buttonClass="btn btn-ghost px-3 py-1.5 text-sm text-accent-600" confirm={`Hapus kategori "${c.name}"?`}>
                        <input type="hidden" name="id" value={c.id} />
                      </AdminForm>
                    )}
                  </div>
                </details>
              </section>
          ),
        }))}
      />
      <section className="card p-4">
        <h2 className="mb-3 font-heading text-lg font-extrabold">Tambah kategori</h2>
        <AdminForm action={saveCategory} submit="Tambah" resetOnSuccess className="grid gap-3 sm:grid-cols-2">
          <CategoryFields nextOrder={Math.max(0, ...(categories ?? []).map((c) => c.sort_order)) + 1} />
        </AdminForm>
      </section>
    </div>
  );
}
