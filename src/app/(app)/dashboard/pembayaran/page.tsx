import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireUser } from "@/lib/auth";
import { formatDateTimeWib, formatRupiah } from "@/lib/format";
import { isOrderExpired } from "@/lib/payments/order-status";
import type { OrderStatus } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Riwayat pembayaran" };

const STATUS: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: "Menunggu bayar", className: "bg-sun/30 text-ink" },
  paid: { label: "Lunas", className: "bg-emerald-100 text-emerald-900" },
  failed: { label: "Gagal", className: "bg-accent/20 text-ink" },
  expired: { label: "Kedaluwarsa", className: "bg-lavender text-muted" },
  cancelled: { label: "Dibatalkan", className: "bg-lavender text-muted" },
  refunded: { label: "Dikembalikan", className: "bg-lavender text-muted" },
};

export default function PaymentsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-60 rounded-3xl" />}>
      <Payments />
    </Suspense>
  );
}

async function Payments() {
  await requireUser("/dashboard/pembayaran");
  const supabase = await createClient();
  // RLS: hanya order milik user ini.
  const { data: orders } = await supabase
    .from("orders")
    .select("order_code, status, gross_amount, package_name, kind, created_at, paid_at, expires_at, projects(title)")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="grid gap-6">
      <header>
        <Link href="/dashboard" className="text-sm font-semibold text-primary hover:underline">
          ← Dashboard
        </Link>
        <h1 className="mt-1 text-4xl font-extrabold text-ink">Riwayat pembayaran</h1>
      </header>

      {orders?.length ? (
        <ul className="grid gap-3">
          {orders.map((o) => {
            const expired = isOrderExpired(o);
            const st = expired ? STATUS.expired : STATUS[o.status];
            const title = (o.projects as unknown as { title: string } | null)?.title ?? "Projek";
            return (
              <li key={o.order_code} className="card flex flex-wrap items-center gap-x-6 gap-y-2 p-5">
                <div className="min-w-0 flex-1">
                  <p className="font-heading text-lg font-extrabold text-ink">
                    {title} <span className="font-body text-sm font-normal text-muted">· {o.kind === "extend" ? "Perpanjangan" : "Baru"} · {o.package_name}</span>
                  </p>
                  <p className="text-xs text-muted">
                    <span className="font-mono">{o.order_code}</span> · {formatDateTimeWib(o.paid_at ?? o.created_at)} WIB
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${st.className}`}>{st.label}</span>
                <span className="w-28 text-right font-heading text-lg font-extrabold">{formatRupiah(o.gross_amount)}</span>
                {o.status === "pending" && !expired ? (
                  <Link href={`/bayar/${o.order_code}`} className="btn btn-sun px-4 py-2 text-sm">
                    Bayar
                  </Link>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="card px-6 py-12 text-center text-muted">Belum ada pembayaran.</div>
      )}
    </div>
  );
}
