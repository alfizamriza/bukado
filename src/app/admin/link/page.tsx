import type { Metadata } from "next";
import { AdminForm } from "@/components/admin/AdminForm";
import { AdminHeader, PAGE_SIZE, Pager, pageOf, Pill, sp } from "@/components/admin/ui";
import { emailsFor } from "@/lib/admin/server";
import { requireAdmin } from "@/lib/auth";
import { formatDateTimeWib, requestTimeMs } from "@/lib/format";
import { projectAccess } from "@/lib/projects/access";
import { accessBadge } from "@/lib/projects/badge";
import { createClient } from "@/lib/supabase/server";
import { extendProject, setProjectDisabled } from "../_actions/projects";

export const metadata: Metadata = { title: "Link · Admin" };

const FILTERS = {
  semua: "Semua",
  aktif: "Aktif",
  segera: "Habis ≤ 7 hari",
  berakhir: "Berakhir",
  belum: "Belum publish",
  nonaktif: "Dinonaktifkan",
} as const;
type Filter = keyof typeof FILTERS;

export default async function AdminLinksPage({ searchParams }: PageProps<"/admin/link">) {
  await requireAdmin("/admin/link");
  const q = await searchParams;
  const filter: Filter = (Object.keys(FILTERS) as Filter[]).find((f) => f === sp(q.status)) ?? "semua";
  const search = sp(q.q)?.trim().toLowerCase().replace(/[^a-z0-9 -]/g, "").slice(0, 40);
  const page = pageOf(q.page);
  const now = requestTimeMs();
  const nowIso = new Date(now).toISOString();

  const supabase = await createClient();
  let query = supabase
    .from("projects")
    .select("id, title, slug, user_id, template_id, is_lifetime, active_until, pending_days, publish_deadline, first_published_at, disabled_at, disabled_reason, is_free_claim, created_at")
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  // Projek yang belum pernah dibayar disembunyikan (bukan "link").
  query = query.or("is_lifetime.eq.true,pending_days.gt.0,active_until.not.is.null,disabled_at.not.is.null");
  if (filter === "aktif") query = query.is("disabled_at", null).or(`is_lifetime.eq.true,active_until.gt.${nowIso}`);
  if (filter === "segera") query = query.is("disabled_at", null).eq("is_lifetime", false).gt("active_until", nowIso).lte("active_until", new Date(now + 7 * 86_400_000).toISOString());
  if (filter === "berakhir") query = query.is("disabled_at", null).eq("is_lifetime", false).lte("active_until", nowIso);
  if (filter === "belum") query = query.is("disabled_at", null).is("first_published_at", null);
  if (filter === "nonaktif") query = query.not("disabled_at", "is", null);
  if (search) query = query.or(`slug.ilike.%${search.replace(/ /g, "-")}%,title.ilike.%${search}%`);
  const { data } = await query;
  const rows = (data ?? []).slice(0, PAGE_SIZE);

  const [emails, { data: templates }] = await Promise.all([emailsFor(rows.map((p) => p.user_id)), supabase.from("templates").select("id, name")]);
  const tplName = new Map((templates ?? []).map((t) => [t.id, t.name]));

  return (
    <div>
      <AdminHeader title="Link" desc="Semua projek yang sudah dibayar. Perpanjangan manual & nonaktifkan tercatat di log." />

      <form className="card mb-4 flex flex-wrap items-end gap-3 p-4" role="search">
        <label className="grid flex-1 gap-1 text-xs font-bold text-muted">
          Cari slug / judul
          <input name="q" defaultValue={search} className="field" />
        </label>
        <label className="grid gap-1 text-xs font-bold text-muted">
          Status
          <select name="status" defaultValue={filter} className="field">
            {Object.entries(FILTERS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <button className="btn btn-primary px-4 py-2 text-sm">Filter</button>
      </form>

      <ul className="grid gap-3">
        {rows.map((p) => {
          const access = projectAccess(p, now);
          const badge = accessBadge(access);
          return (
            <li key={p.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-heading text-lg font-extrabold text-ink">{p.title}</p>
                  <p className="text-sm text-muted">
                    {p.slug ? (
                      <a href={`/${p.slug}`} target="_blank" rel="noopener" className="font-mono text-primary hover:underline">
                        /{p.slug}
                      </a>
                    ) : (
                      "belum publish"
                    )}{" "}
                    · {tplName.get(p.template_id)} · {emails.get(p.user_id)}
                  </p>
                  {badge.detail ? <p className="text-xs text-muted">{badge.detail}</p> : null}
                  {p.disabled_at ? (
                    <p className="text-xs text-accent-600">
                      Dinonaktifkan {formatDateTimeWib(p.disabled_at)}: {p.disabled_reason}
                    </p>
                  ) : null}
                </div>
                <span className="flex gap-1.5">
                  {p.is_free_claim ? <Pill className="bg-emerald-500 text-white">Gratis</Pill> : null}
                  <Pill className={badge.className}>{badge.label}</Pill>
                </span>
              </div>

              <details className="mt-3">
                <summary className="cursor-pointer text-sm font-bold text-primary">Kelola</summary>
                <div className="mt-3 grid gap-4 md:grid-cols-2">
                  <AdminForm action={extendProject} submit="Perpanjang" className="grid gap-2 rounded-2xl bg-lavender/40 p-3">
                    <input type="hidden" name="projectId" value={p.id} />
                    <p className="text-sm font-bold">Perpanjang manual (gratis)</p>
                    {p.is_lifetime ? (
                      <p className="text-sm text-muted">Sudah Selamanya.</p>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-3">
                          <label className="grid gap-1 text-xs font-bold text-muted">
                            Tambah hari
                            <input name="days" type="number" min={1} max={3650} defaultValue={7} className="field w-28" />
                          </label>
                          <label className="flex items-center gap-2 self-end pb-2 text-sm font-bold">
                            <input type="checkbox" name="lifetime" className="h-4 w-4 accent-primary" /> Jadikan Selamanya
                          </label>
                        </div>
                        <label className="grid gap-1 text-xs font-bold text-muted">
                          Catatan (wajib)
                          <input name="note" required minLength={3} maxLength={200} className="field" placeholder="mis. kompensasi gangguan" />
                        </label>
                      </>
                    )}
                  </AdminForm>

                  {p.disabled_at ? (
                    <AdminForm action={setProjectDisabled} submit="Aktifkan lagi" buttonClass="btn btn-sun px-4 py-2 text-sm" className="grid gap-2 rounded-2xl bg-lavender/40 p-3">
                      <input type="hidden" name="projectId" value={p.id} />
                      <input type="hidden" name="disabled" value="0" />
                      <p className="text-sm font-bold">Link sedang dinonaktifkan</p>
                    </AdminForm>
                  ) : (
                    <AdminForm
                      action={setProjectDisabled}
                      submit="Nonaktifkan"
                      buttonClass="btn btn-pink px-4 py-2 text-sm"
                      confirm={`Nonaktifkan "${p.title}"? Link akan menampilkan "Link tidak tersedia" dan pemilik tidak bisa mengedit.`}
                      className="grid gap-2 rounded-2xl bg-lavender/40 p-3"
                    >
                      <input type="hidden" name="projectId" value={p.id} />
                      <input type="hidden" name="disabled" value="1" />
                      <p className="text-sm font-bold">Nonaktifkan link</p>
                      <label className="grid gap-1 text-xs font-bold text-muted">
                        Alasan (wajib, dicatat)
                        <input name="reason" required minLength={3} maxLength={300} className="field" placeholder="mis. melanggar ketentuan" />
                      </label>
                    </AdminForm>
                  )}
                </div>
              </details>
            </li>
          );
        })}
        {rows.length ? null : <li className="card p-8 text-center text-muted">Tidak ada data.</li>}
      </ul>
      <Pager basePath="/admin/link" params={{ q: search, status: filter === "semua" ? undefined : filter }} page={page} hasNext={(data?.length ?? 0) > PAGE_SIZE} />
    </div>
  );
}
