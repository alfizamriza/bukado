import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { Alert } from "@/components/ui/form";
import { requireUser } from "@/lib/auth";
import { canEdit, projectAccess } from "@/lib/projects/access";
import { accessBadge } from "@/lib/projects/badge";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse rounded-3xl bg-lavender/50" aria-hidden="true" />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function Dashboard({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  const user = await requireUser("/dashboard");
  const params = await searchParams;
  const name = user.fullName?.split(" ")[0] ?? "kamu";

  return (
    <div className="grid gap-8">
      {params.sandi === "diperbarui" ? <Alert tone="success">Kata sandi berhasil diperbarui.</Alert> : null}

      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-accent-600">Dashboard</p>
          <h1 className="text-4xl font-extrabold text-ink">Halo, {name}!</h1>
          <p className="mt-1 text-muted">
            {user.email}
            {user.role === "admin" ? (
              <span className="ml-2 rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-ink">Admin</span>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/pembayaran" className="btn btn-outline">
            Riwayat pembayaran
          </Link>
          <Link href="/katalog" className="btn btn-primary">
            + Buat kado baru
          </Link>
        </div>
      </section>

      <Suspense fallback={<div className="h-40 animate-pulse rounded-3xl bg-lavender/50" aria-hidden="true" />}>
        <ProjectList />
      </Suspense>
    </div>
  );
}

async function ProjectList() {
  const supabase = await createClient();
  // RLS: hanya projek milik user ini.
  const { data: projects } = await supabase
    .from("projects")
    .select("id, title, slug, template_id, updated_at, is_lifetime, active_until, pending_days, publish_deadline, first_published_at, disabled_at")
    .order("created_at", { ascending: false })
    .limit(100);

  const ids = [...new Set((projects ?? []).map((p) => p.template_id))];
  const { data: templates } = ids.length ? await supabase.from("templates").select("id, name").in("id", ids) : { data: [] };
  const templateName = new Map((templates ?? []).map((t) => [t.id, t.name]));

  // Projek dari order yang tidak pernah dibayar tidak ditampilkan (lihat Riwayat pembayaran).
  const rows = (projects ?? []).map((p) => ({ ...p, access: projectAccess(p) })).filter((p) => p.access.state !== "unpaid");

  if (!rows.length) {
    return (
      <section className="card grid place-items-center gap-4 px-6 py-14 text-center">
        <LogoMark size={88} />
        <h2 className="text-2xl font-extrabold">Belum ada projek</h2>
        <p className="max-w-md text-muted">
          Pilih template dari katalog dan selesaikan pembayaran. Projekmu akan muncul di sini, siap diedit.
        </p>
        <Link href="/katalog" className="btn btn-sun">
          Lihat katalog
        </Link>
      </section>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {rows.map((p) => {
        const badge = accessBadge(p.access);
        return (
          <li key={p.id} className="card grid gap-3 p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate font-heading text-xl font-extrabold text-ink">{p.title}</h2>
                <p className="text-sm text-muted">{templateName.get(p.template_id) ?? "Template"}</p>
              </div>
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${badge.className}`}>{badge.label}</span>
            </div>
            {badge.detail ? <p className="text-sm text-muted">{badge.detail}</p> : null}
            {p.slug ? <p className="truncate font-mono text-xs text-primary">/{p.slug}</p> : null}
            <div className="flex flex-wrap gap-2">
              {canEdit(p.access) ? (
                <Link href={`/editor/${p.id}`} className="btn btn-primary px-4 py-2 text-sm">
                  Edit
                </Link>
              ) : null}
              <Link href={`/dashboard/projek/${p.id}`} className="btn btn-outline px-4 py-2 text-sm">
                {p.slug ? "Link, QR & statistik" : "Detail"}
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
