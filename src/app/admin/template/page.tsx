import type { Metadata } from "next";
import { AdminForm } from "@/components/admin/AdminForm";
import { AdminUpload } from "@/components/admin/AdminUpload";
import { CatalogPreview, PickedImageProvider } from "@/components/admin/CatalogPreview";
import { DemoSpotifyField } from "@/components/admin/DemoSpotifyField";
import { SortableList } from "@/components/admin/SortableList";
import { AdminHeader, Pill } from "@/components/admin/ui";
import { TemplateThumb } from "@/components/catalog/TemplateCard";
import { isoToWibLocal } from "@/lib/admin/server";
import { requireAdmin } from "@/lib/auth";
import { formatRupiah, requestTimeMs } from "@/lib/format";
import { applyPromo } from "@/lib/promo";
import { storagePublicUrl } from "@/lib/supabase/public";
import { isSpotifySearchConfigured } from "@/lib/spotify-api";
import { createClient } from "@/lib/supabase/server";
import { updateTemplate } from "../_actions/catalog";

export const metadata: Metadata = { title: "Template · Admin" };

export default async function AdminTemplatesPage() {
  await requireAdmin("/admin/template");
  const spotifySearch = isSpotifySearchConfigured();
  const supabase = await createClient();
  const [{ data: templates }, { data: categories }, { data: projects }, { data: paid }, { data: tracks }] = await Promise.all([
    supabase.from("templates").select("*").order("sort_order"),
    supabase.from("categories").select("id, name").order("sort_order"),
    supabase.from("projects").select("id, template_id"),
    supabase.from("orders").select("project_id, gross_amount").eq("status", "paid"),
    supabase.from("music_tracks").select("id, title, artist, is_active").order("sort_order").order("title"),
  ]);

  const now = requestTimeMs();

  // Statistik per template: jumlah projek & pendapatan lunas.
  const projectTpl = new Map((projects ?? []).map((p) => [p.id, p.template_id]));
  const stats = new Map<string, { projects: number; orders: number; revenue: number }>();
  for (const p of projects ?? []) {
    const s = stats.get(p.template_id) ?? { projects: 0, orders: 0, revenue: 0 };
    s.projects++;
    stats.set(p.template_id, s);
  }
  for (const o of paid ?? []) {
    const t = projectTpl.get(o.project_id);
    const s = t ? stats.get(t) : undefined;
    if (s) {
      s.orders++;
      s.revenue += o.gross_amount;
    }
  }

  return (
    <div>
      <AdminHeader title="Template" desc="Harga & tampilan katalog. Template baru ditambahkan lewat kode (komponen React), lalu muncul di sini." />
      <SortableList
        table="templates"
        items={(templates ?? []).map((t) => {
          const s = stats.get(t.id) ?? { projects: 0, orders: 0, revenue: 0 };
          const promo = applyPromo(t.price_per_day, t.promo_percent, t.promo_until, now);
          const thumbnailUrl = t.thumbnail_path ? storagePublicUrl("template-thumbnails", t.thumbnail_path) : null;
          return {
            id: t.id,
            label: t.name,
            content: (
              <PickedImageProvider savedPath={t.thumbnail_path}>
                <div className="card grid gap-5 p-5 md:grid-cols-[200px_minmax(0,1fr)]">
                  <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-2">
                    {thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- thumbnail dari bucket publik, ukuran kecil
                      <img src={thumbnailUrl} alt="" className="aspect-[3/4] w-full rounded-2xl object-cover ring-2 ring-lavender" />
                    ) : (
                      <div className="grid aspect-[3/4] w-full place-items-center rounded-2xl bg-lavender/50 p-2 text-center text-xs text-muted">Thumbnail bawaan komponen</div>
                    )}
                    <AdminUpload kind="thumbnail" accept="image/jpeg,image/png,image/webp,image/avif" fields={{ templateId: t.id }} label="Ganti" />
                  </div>

                  <div className="grid min-w-0 content-start gap-3">
                    <div className="flex flex-wrap items-center gap-2 pr-12">
                      <h2 className="font-heading text-xl font-extrabold">{t.name}</h2>
                      <span className="font-mono text-xs text-muted">/{t.slug}</span>
                      {t.is_visible ? <Pill className="bg-emerald-100 text-emerald-900">Tampil</Pill> : <Pill>Tersembunyi</Pill>}
                      {t.is_featured ? <Pill className="bg-sun/40 text-ink">Unggulan</Pill> : null}
                      {t.demo_spotify ? <Pill className="bg-[#1DB954] text-white">Demo: Spotify</Pill> : t.demo_music_id ? <Pill className="bg-sky-500 text-white">Demo: pustaka</Pill> : null}
                      {t.is_free ? <Pill className="bg-emerald-500 text-white">Gratis · {t.free_days ? `${t.free_days} hari` : "selamanya"}</Pill> : null}
                    </div>
                    <p className="text-sm text-muted">
                      {s.projects} projek · {s.orders} transaksi lunas · <b className="text-ink">{formatRupiah(s.revenue)}</b>
                    </p>

                    <details>
                      <summary className="cursor-pointer text-sm font-bold text-primary">Edit</summary>
                      <CatalogPreview
                        saved={{
                          slug: t.slug,
                          name: t.name,
                          pricePerDay: t.price_per_day,
                          effectivePricePerDay: promo.price,
                          promoPercent: promo.percent,
                          isFree: t.is_free,
                          freeDays: t.free_days,
                        }}
                        savedVisible={t.is_visible}
                        thumb={<TemplateThumb template={{ name: t.name, thumbnailUrl, componentKey: t.component_key }} />}
                      >
                        <AdminForm action={updateTemplate} className="grid gap-3 sm:grid-cols-2">
                          <input type="hidden" name="id" value={t.id} />
                          <label className="grid gap-1 text-xs font-bold text-muted">
                            Nama
                            <input name="name" required minLength={2} maxLength={80} defaultValue={t.name} className="field" />
                          </label>
                          <label className="grid gap-1 text-xs font-bold text-muted">
                            Kategori
                            <select name="category_id" defaultValue={t.category_id} className="field">
                              {(categories ?? []).map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="grid gap-1 text-xs font-bold text-muted sm:col-span-2">
                            Tagline
                            <input name="tagline" maxLength={120} defaultValue={t.tagline ?? ""} className="field" />
                          </label>
                          <label className="grid gap-1 text-xs font-bold text-muted sm:col-span-2">
                            Deskripsi
                            <textarea name="description" maxLength={1000} rows={3} defaultValue={t.description ?? ""} className="field" />
                          </label>
                          <label className="grid gap-1 text-xs font-bold text-muted">
                            Harga per hari (Rp)
                            <input name="price_per_day" type="number" min={0} required defaultValue={t.price_per_day} className="field" />
                          </label>
                          <label className="grid gap-1 text-xs font-bold text-muted">
                            Harga Selamanya (Rp, kosong = tidak dijual)
                            <input name="lifetime_price" type="number" min={0} defaultValue={t.lifetime_price ?? ""} className="field" />
                          </label>
                          <label className="grid gap-1 text-xs font-bold text-muted">
                            Diskon katalog / harga coret (%)
                            <input name="promo_percent" type="number" min={0} max={90} defaultValue={t.promo_percent} className="field" />
                          </label>
                          <label className="grid gap-1 text-xs font-bold text-muted">
                            Diskon berlaku sampai (WIB, kosong = tanpa batas)
                            <input name="promo_until" type="datetime-local" defaultValue={isoToWibLocal(t.promo_until)} className="field" />
                          </label>
                          <div className="grid gap-2 rounded-2xl bg-emerald-50 p-3 sm:col-span-2 sm:grid-cols-2">
                            <label className="flex items-center gap-2 text-sm font-bold text-ink">
                              <input type="checkbox" name="is_free" defaultChecked={t.is_free} className="h-4 w-4 accent-primary" /> Gratis (tanpa bayar)
                            </label>
                            <label className="grid gap-1 text-xs font-bold text-muted">
                              Masa aktif projek gratis (hari, kosong = selamanya)
                              <input name="free_days" type="number" min={1} max={3650} defaultValue={t.free_days ?? ""} className="field" />
                            </label>
                            <p className="text-xs text-muted sm:col-span-2">User langsung masuk editor tanpa pembayaran. Satu projek gratis per akun per template; perpanjangan tetap berbayar.</p>
                          </div>
                          <div className="grid gap-2 rounded-2xl bg-sky-50 p-3 sm:col-span-2 sm:grid-cols-2">
                            <p className="text-sm font-bold text-ink sm:col-span-2">🎵 Musik halaman demo</p>
                            <label className="grid gap-1 text-xs font-bold text-muted">
                              Lagu dari pustaka
                              <select name="demo_music_id" defaultValue={t.demo_music_id ?? ""} className="field">
                                <option value="">— Musik bawaan Bukado —</option>
                                {(tracks ?? []).map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.title}
                                    {m.artist ? ` — ${m.artist}` : ""}
                                    {m.is_active ? "" : " (nonaktif)"}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <DemoSpotifyField initialId={t.demo_spotify ?? null} searchEnabled={spotifySearch} />
                            <p className="text-xs text-muted sm:col-span-2">
                              Isi salah satu; keduanya kosong = musik bawaan orisinal. Spotify tampil sebagai player dan mulai saat pengunjung pertama kali mengetuk layar (tanpa akun Spotify hanya cuplikan 30 detik; Safari iPhone bisa tetap meminta tekan play).
                              Lagu pustaka diputar otomatis.
                            </p>
                          </div>
                          <input type="hidden" name="sort_order" value={t.sort_order} />
                          <div className="flex flex-wrap items-end gap-4 pb-2">
                            <label className="flex items-center gap-2 text-sm font-bold">
                              <input type="checkbox" name="is_visible" defaultChecked={t.is_visible} className="h-4 w-4 accent-primary" /> Tampil di katalog
                            </label>
                            <label className="flex items-center gap-2 text-sm font-bold">
                              <input type="checkbox" name="is_featured" defaultChecked={t.is_featured} className="h-4 w-4 accent-primary" /> Unggulan
                            </label>
                          </div>
                        </AdminForm>
                      </CatalogPreview>
                    </details>
                  </div>
                </div>
              </PickedImageProvider>
            ),
          };
        })}
      />
    </div>
  );
}
