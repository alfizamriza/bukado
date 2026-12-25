import Link from "next/link";
import { AdminHeader, ORDER_STATUS, Pill, sp } from "@/components/admin/ui";
import { emailsFor } from "@/lib/admin/server";
import { requireAdmin } from "@/lib/auth";
import { formatDateTimeWib, formatDateWib, formatRupiah, requestTimeMs } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const DAY_MS = 86_400_000;
const RANGES = { "7": 7, "30": 30, "90": 90 } as const;
const wibDate = (ms: number) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 10);

type Stats = {
  revenue: number;
  paid_orders: number;
  all_orders: number;
  new_users: number;
  total_users: number;
  active_links: number;
  expiring_7d: number;
  daily: { day: string; revenue: number; orders: number }[];
  top_templates: { template_id: string; orders: number; revenue: number }[];
};

export default async function AdminHomePage({ searchParams }: PageProps<"/admin">) {
  // Dicek ulang di halaman (defense in depth), meski layout sudah mengecek.
  await requireAdmin();
  const r = sp((await searchParams).r);
  const days = RANGES[(r ?? "30") as keyof typeof RANGES] ?? 30;

  const now = requestTimeMs();
  // Awal hari WIB, (days-1) hari lalu.
  const fromDay = wibDate(now - (days - 1) * DAY_MS);
  const from = new Date(`${fromDay}T00:00:00+07:00`).toISOString();
  const to = new Date(now + 60_000).toISOString();

  const supabase = await createClient();
  const [{ data: raw, error }, { data: recent }, { data: expiring }, { data: templates }] = await Promise.all([
    createAdminClient().rpc("admin_stats", { p_from: from, p_to: to }),
    supabase.from("orders").select("order_code, user_id, package_name, gross_amount, status, created_at").order("created_at", { ascending: false }).limit(8),
    supabase
      .from("projects")
      .select("id, title, slug, user_id, active_until")
      .is("disabled_at", null)
      .eq("is_lifetime", false)
      .gt("active_until", new Date(now).toISOString())
      .lte("active_until", new Date(now + 7 * DAY_MS).toISOString())
      .order("active_until")
      .limit(8),
    supabase.from("templates").select("id, name"),
  ]);
  if (error || !raw) throw new Error("Gagal memuat statistik admin. Sudah menjalankan migrasi 0007?");
  const s = raw as unknown as Stats;
  const emails = await emailsFor([...(recent ?? []).map((o) => o.user_id), ...(expiring ?? []).map((p) => p.user_id)]);
  const tplName = new Map((templates ?? []).map((t) => [t.id, t.name]));

  const byDay = new Map(s.daily.map((d) => [d.day, d]));
  const series = Array.from({ length: days }, (_, i) => wibDate(now - (days - 1 - i) * DAY_MS));
  const max = Math.max(1, ...s.daily.map((d) => d.revenue));

  const cards = [
    { label: "Pendapatan", value: formatRupiah(s.revenue), sub: `${s.paid_orders} transaksi lunas` },
    { label: "Transaksi dibuat", value: String(s.all_orders), sub: s.all_orders ? `${Math.round((s.paid_orders / s.all_orders) * 100)}% lunas` : "—" },
    { label: "User baru", value: String(s.new_users), sub: `total ${s.total_users}` },
    { label: "Link aktif", value: String(s.active_links), sub: `${s.expiring_7d} habis ≤ 7 hari` },
  ];

  return (
    <div className="grid gap-6">
      <AdminHeader title="Ringkasan" desc={`${days} hari terakhir (WIB).`}>
        <div className="flex gap-1.5">
          {Object.keys(RANGES).map((k) => (
            <Link key={k} href={k === "30" ? "/admin" : `/admin?r=${k}`} className={`rounded-full px-3 py-1.5 text-sm font-bold ${String(days) === k ? "bg-primary text-white" : "bg-white text-muted ring-2 ring-lavender"}`}>
              {k} hari
            </Link>
          ))}
        </div>
      </AdminHeader>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <p className="text-sm text-muted">{c.label}</p>
            <p className="mt-1 font-heading text-3xl font-extrabold text-ink">{c.value}</p>
            <p className="mt-1 text-xs text-muted">{c.sub}</p>
          </div>
        ))}
      </div>

      <section className="card grid gap-3 p-5">
        <h2 className="font-heading text-xl font-extrabold">Pendapatan harian</h2>
        <div className="flex h-40 items-end gap-[2px]" role="img" aria-label={`Grafik pendapatan ${days} hari terakhir`}>
          {series.map((d) => {
            const v = byDay.get(d);
            return (
              <div key={d} className="group relative flex h-full flex-1 items-end" title={`${d}: ${formatRupiah(v?.revenue ?? 0)} (${v?.orders ?? 0} transaksi)`}>
                <div className="w-full rounded-t bg-primary/85" style={{ height: `${v ? Math.max(3, (v.revenue / max) * 100) : 1}%`, opacity: v ? 1 : 0.3 }} />
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-xs text-muted">
          <span>{formatDateWib(from)}</span>
          <span>Hari ini</span>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card grid content-start gap-3 p-5">
          <h2 className="font-heading text-xl font-extrabold">Template terlaris</h2>
          {s.top_templates.length ? (
            <ol className="grid gap-2 text-sm">
              {s.top_templates.map((t, i) => (
                <li key={t.template_id} className="flex items-center justify-between gap-3">
                  <span>
                    <b className="text-muted">{i + 1}.</b> {tplName.get(t.template_id) ?? "—"}
                  </span>
                  <span className="text-muted">
                    {t.orders}× · <b className="text-ink">{formatRupiah(t.revenue)}</b>
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted">Belum ada penjualan di rentang ini.</p>
          )}
        </section>

        <section className="card grid content-start gap-3 p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="font-heading text-xl font-extrabold">Segera habis (≤ 7 hari)</h2>
            <Link href="/admin/link?status=segera" className="text-sm font-semibold text-primary hover:underline">
              Semua →
            </Link>
          </div>
          {expiring?.length ? (
            <ul className="grid gap-2 text-sm">
              {expiring.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate">
                    {p.title} <span className="text-muted">· {emails.get(p.user_id)}</span>
                  </span>
                  <span className="shrink-0 text-muted">{formatDateWib(p.active_until!)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Tidak ada.</p>
          )}
        </section>
      </div>

      <section className="card grid gap-3 p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-heading text-xl font-extrabold">Transaksi terbaru</h2>
          <Link href="/admin/transaksi" className="text-sm font-semibold text-primary hover:underline">
            Semua →
          </Link>
        </div>
        <ul className="grid gap-2 text-sm">
          {(recent ?? []).map((o) => (
            <li key={o.order_code} className="flex flex-wrap items-center justify-between gap-2">
              <span className="min-w-0 truncate">
                <span className="font-mono text-xs">{o.order_code}</span> · {emails.get(o.user_id)} · {o.package_name}
              </span>
              <span className="flex items-center gap-2">
                <span className="text-muted">{formatDateTimeWib(o.created_at)}</span>
                <b>{formatRupiah(o.gross_amount)}</b>
                <Pill className={ORDER_STATUS[o.status]?.className}>{ORDER_STATUS[o.status]?.label ?? o.status}</Pill>
              </span>
            </li>
          ))}
          {recent?.length ? null : <li className="text-muted">Belum ada transaksi.</li>}
        </ul>
      </section>
    </div>
  );
}
