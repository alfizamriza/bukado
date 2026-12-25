import type { Metadata } from "next";
import { AdminHeader, PAGE_SIZE, Pager, pageOf, Table } from "@/components/admin/ui";
import { emailsFor } from "@/lib/admin/server";
import { requireAdmin } from "@/lib/auth";
import { formatDateTimeWib } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Log · Admin" };

export default async function AdminLogPage({ searchParams }: PageProps<"/admin/log">) {
  await requireAdmin("/admin/log");
  const page = pageOf((await searchParams).page);
  const supabase = await createClient();
  const { data } = await supabase
    .from("admin_audit_logs")
    .select("id, admin_id, action, target_table, target_id, payload, created_at")
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const rows = (data ?? []).slice(0, PAGE_SIZE);
  const emails = await emailsFor(rows.flatMap((r) => (r.admin_id ? [r.admin_id] : [])));

  return (
    <div>
      <AdminHeader title="Log aksi admin" desc="Semua perubahan dari dashboard admin. Tidak bisa diubah dari aplikasi." />
      <Table head={["Waktu", "Admin", "Aksi", "Target", "Detail"]} empty={!rows.length}>
        {rows.map((r) => (
          <tr key={r.id} className="align-top">
            <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDateTimeWib(r.created_at)}</td>
            <td className="px-4 py-3">{r.admin_id ? emails.get(r.admin_id) : "—"}</td>
            <td className="px-4 py-3 font-mono text-xs font-bold">{r.action}</td>
            <td className="px-4 py-3 font-mono text-xs text-muted">
              {r.target_table}
              {r.target_id ? `/${r.target_id.slice(0, 8)}` : ""}
            </td>
            <td className="max-w-md px-4 py-3">
              <code className="block break-all text-xs text-muted">{JSON.stringify(r.payload)}</code>
            </td>
          </tr>
        ))}
      </Table>
      <Pager basePath="/admin/log" params={{}} page={page} hasNext={(data?.length ?? 0) > PAGE_SIZE} />
    </div>
  );
}
