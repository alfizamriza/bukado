import type { Metadata } from "next";
import { AdminHeader, Pager, pageOf, Pill, Table } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { formatDateTimeWib, formatDateWib, formatRupiah } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pengguna · Admin" };

const PER_PAGE = 50;

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/pengguna">) {
  await requireAdmin("/admin/pengguna");
  const page = pageOf((await searchParams).page);

  // Email & info login hanya ada di auth.users → Admin API (secret key), setelah requireAdmin().
  const { data: list } = await createAdminClient().auth.admin.listUsers({ page, perPage: PER_PAGE });
  const users = list?.users ?? [];
  const ids = users.map((u) => u.id);

  const supabase = await createClient();
  const [{ data: profiles }, { data: projects }, { data: orders }] = ids.length
    ? await Promise.all([
        supabase.from("profiles").select("id, full_name, role").in("id", ids),
        supabase.from("projects").select("user_id").in("user_id", ids),
        supabase.from("orders").select("user_id, gross_amount").eq("status", "paid").in("user_id", ids),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];

  const profile = new Map((profiles ?? []).map((p) => [p.id, p]));
  const projectCount = new Map<string, number>();
  for (const p of projects ?? []) projectCount.set(p.user_id, (projectCount.get(p.user_id) ?? 0) + 1);
  const spent = new Map<string, number>();
  for (const o of orders ?? []) spent.set(o.user_id, (spent.get(o.user_id) ?? 0) + o.gross_amount);

  return (
    <div>
      <AdminHeader title="Pengguna" desc="Role admin hanya bisa diubah lewat SQL di Supabase (bukan dari aplikasi)." />
      <Table head={["Email", "Nama", "Login via", "Daftar", "Login terakhir", "Projek", "Belanja"]} empty={!users.length}>
        {users.map((u) => {
          const p = profile.get(u.id);
          return (
            <tr key={u.id}>
              <td className="px-4 py-3">
                {u.email}
                {p?.role === "admin" ? <Pill className="ml-2 bg-primary text-white">admin</Pill> : null}
                {u.email_confirmed_at ? null : <Pill className="ml-2">belum verifikasi</Pill>}
              </td>
              <td className="px-4 py-3">{p?.full_name ?? "—"}</td>
              <td className="px-4 py-3 text-muted">{(u.app_metadata?.providers as string[] | undefined)?.join(", ") ?? u.app_metadata?.provider ?? "—"}</td>
              <td className="px-4 py-3 text-muted">{formatDateWib(u.created_at)}</td>
              <td className="px-4 py-3 text-muted">{u.last_sign_in_at ? formatDateTimeWib(u.last_sign_in_at) : "—"}</td>
              <td className="px-4 py-3">{projectCount.get(u.id) ?? 0}</td>
              <td className="px-4 py-3 font-bold">{formatRupiah(spent.get(u.id) ?? 0)}</td>
            </tr>
          );
        })}
      </Table>
      <Pager basePath="/admin/pengguna" params={{}} page={page} hasNext={users.length === PER_PAGE} />
    </div>
  );
}
