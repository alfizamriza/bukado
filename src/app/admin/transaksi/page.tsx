import type { Metadata } from "next";
import { sendPaymentReminder } from "@/app/admin/_actions/orders";
import { AdminForm } from "@/components/admin/AdminForm";
import { AdminHeader, ORDER_STATUS, PAGE_SIZE, Pager, pageOf, Pill, sp, Table } from "@/components/admin/ui";
import { emailsFor } from "@/lib/admin/server";
import { requireAdmin } from "@/lib/auth";
import { smtpEnv } from "@/lib/env.server";
import { formatDateTimeWib, formatRupiah, requestTimeMs } from "@/lib/format";
import { isOrderExpired } from "@/lib/payments/order-status";
import { REMINDER_ACTION, reminderWaitMs } from "@/lib/payments/reminder";
import { createClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/supabase/database.types";

export const metadata: Metadata = { title: "Transaksi · Admin" };

const STATUSES = Object.keys(ORDER_STATUS) as OrderStatus[];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/transaksi">) {
  await requireAdmin("/admin/transaksi");
  const q = await searchParams;
  const status = STATUSES.find((s) => s === sp(q.status));
  const code = sp(q.q)?.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 30);
  const from = DATE_RE.test(sp(q.dari) ?? "") ? sp(q.dari) : undefined;
  const to = DATE_RE.test(sp(q.sampai) ?? "") ? sp(q.sampai) : undefined;
  const page = pageOf(q.page);

  const supabase = await createClient();
  let query = supabase
    .from("orders")
    .select("id, order_code, user_id, project_id, kind, package_name, gross_amount, promo_discount, status, payment_type, created_at, paid_at, expires_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE); // +1 baris untuk tahu ada halaman berikutnya
  if (status) query = query.eq("status", status);
  if (code) query = query.ilike("order_code", `%${code}%`);
  if (from) query = query.gte("created_at", new Date(`${from}T00:00:00+07:00`).toISOString());
  if (to) query = query.lt("created_at", new Date(Date.parse(`${to}T00:00:00+07:00`) + 86_400_000).toISOString());
  const { data, count } = await query;
  const rows = (data ?? []).slice(0, PAGE_SIZE);

  const now = requestTimeMs();
  const emailReady = smtpEnv() !== null;
  const waiting = rows.filter((o) => o.status === "pending" && !isOrderExpired(o, now));

  const [emails, { data: projects }, { data: reminders }] = await Promise.all([
    emailsFor(rows.map((o) => o.user_id)),
    rows.length ? supabase.from("projects").select("id, title").in("id", [...new Set(rows.map((o) => o.project_id))]) : Promise.resolve({ data: [] }),
    waiting.length
      ? supabase
          .from("admin_audit_logs")
          .select("target_id, created_at")
          .eq("action", REMINDER_ACTION)
          .in("target_id", waiting.map((o) => o.id))
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);
  // Urut naik: yang terakhir menimpa, jadi Map berisi pengingat terbaru.
  const reminded = new Map((reminders ?? []).map((r) => [r.target_id, r.created_at]));
  const waitingIds = new Set(waiting.map((o) => o.id));
  const titles = new Map((projects ?? []).map((p) => [p.id, p.title]));
  const total = rows.filter((o) => o.status === "paid").reduce((a, o) => a + o.gross_amount, 0);

  return (
    <div>
      <AdminHeader title="Transaksi" desc={`${count ?? 0} transaksi · lunas di halaman ini ${formatRupiah(total)}. Status lunas hanya dari DOKU atau KiPay yang sudah diverifikasi server.`} />

      <form className="card mb-4 grid gap-3 p-4 sm:grid-cols-[1fr_auto_auto_auto_auto] sm:items-end" role="search">
        <label className="grid gap-1 text-xs font-bold text-muted">
          Kode order
          <input name="q" defaultValue={code} className="field" placeholder="BKD-…" />
        </label>
        <label className="grid gap-1 text-xs font-bold text-muted">
          Status
          <select name="status" defaultValue={status ?? ""} className="field">
            <option value="">Semua</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {ORDER_STATUS[s]!.label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-xs font-bold text-muted">
          Dari
          <input type="date" name="dari" defaultValue={from} className="field" />
        </label>
        <label className="grid gap-1 text-xs font-bold text-muted">
          Sampai
          <input type="date" name="sampai" defaultValue={to} className="field" />
        </label>
        <button className="btn btn-primary px-4 py-2 text-sm">Filter</button>
      </form>

      <Table head={["Kode", "Dibuat", "Pembeli", "Projek", "Paket", "Total", "Status", "Pengingat"]} empty={!rows.length}>
        {rows.map((o) => (
          <tr key={o.id}>
            <td className="px-4 py-3 font-mono text-xs">{o.order_code}</td>
            <td className="px-4 py-3 text-muted">{formatDateTimeWib(o.created_at)}</td>
            <td className="px-4 py-3">{emails.get(o.user_id)}</td>
            <td className="px-4 py-3">
              {titles.get(o.project_id) ?? "—"}
              {o.kind === "extend" ? <span className="ml-1 text-xs text-muted">(perpanjang)</span> : null}
            </td>
            <td className="px-4 py-3">{o.package_name}</td>
            <td className="px-4 py-3 font-bold">
              {formatRupiah(o.gross_amount)}
              {o.promo_discount ? <span className="block text-xs font-normal text-muted">promo −{formatRupiah(o.promo_discount)}</span> : null}
            </td>
            <td className="px-4 py-3">
              <Pill className={ORDER_STATUS[o.status]?.className}>{ORDER_STATUS[o.status]?.label}</Pill>
              {o.paid_at ? <span className="block text-xs text-muted">{o.payment_type ?? ""} · {formatDateTimeWib(o.paid_at)}</span> : null}
            </td>
            <td className="px-4 py-3">
              {!waitingIds.has(o.id) ? (
                <span className="text-muted">—</span>
              ) : (
                <>
                  {emailReady && reminderWaitMs(reminded.get(o.id), now) === 0 ? (
                    <AdminForm
                      action={sendPaymentReminder}
                      submit="Ingatkan"
                      pendingText="Mengirim…"
                      confirm={`Kirim email pengingat pembayaran ke ${emails.get(o.user_id)}?`}
                      buttonClass="btn btn-outline whitespace-nowrap px-3 py-1.5 text-sm"
                      inline
                    >
                      <input type="hidden" name="orderId" value={o.id} />
                    </AdminForm>
                  ) : null}
                  {reminded.has(o.id) ? <span className="block text-xs text-muted">Terkirim {formatDateTimeWib(reminded.get(o.id)!)}</span> : null}
                  {emailReady ? null : <span className="block text-xs text-muted">SMTP belum diisi</span>}
                </>
              )}
            </td>
          </tr>
        ))}
      </Table>
      <Pager basePath="/admin/transaksi" params={{ q: code, status, dari: from, sampai: to }} page={page} hasNext={(data?.length ?? 0) > PAGE_SIZE} />
    </div>
  );
}
