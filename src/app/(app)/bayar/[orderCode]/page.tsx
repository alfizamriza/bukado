import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { isMidtransConfigured, midtransEnv } from "@/lib/env.server";
import { formatDateTimeWib, formatRupiah } from "@/lib/format";
import { midtransUrls } from "@/lib/midtrans";
import { isOrderExpired } from "@/lib/payments/order-status";
import { createClient } from "@/lib/supabase/server";
import { PaymentPanel } from "./PaymentPanel";

export const metadata: Metadata = { title: "Pembayaran", robots: { index: false } };

export default function PayPage({ params }: PageProps<"/bayar/[orderCode]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-xl animate-pulse rounded-3xl bg-lavender/50" aria-hidden="true" />}>
      <Pay params={params} />
    </Suspense>
  );
}

async function Pay({ params }: Pick<PageProps<"/bayar/[orderCode]">, "params">) {
  const { orderCode } = await params;
  await requireUser(`/bayar/${orderCode}`);
  if (!/^BKD-[0-9]{8}-[A-Z0-9]{6,10}$/.test(orderCode)) notFound();

  // Sesi user + RLS: order milik orang lain tidak terbaca → 404.
  const supabase = await createClient();
  const { data: order } = await supabase
    .from("orders")
    .select("order_code, status, gross_amount, package_name, days, is_lifetime, subtotal, package_discount, promo_discount, snap_token, snap_redirect_url, expires_at, kind, project_id")
    .eq("order_code", orderCode)
    .maybeSingle();
  if (!order) notFound();

  const ready = isMidtransConfigured();
  const expired = isOrderExpired(order);

  return (
    <div className="mx-auto grid max-w-xl gap-6">
      <header className="text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-accent-600">Pembayaran</p>
        <h1 className="text-4xl font-extrabold text-ink">{formatRupiah(order.gross_amount)}</h1>
        <p className="mt-1 text-sm text-muted">
          {order.package_name} · No. pesanan <span className="font-mono font-semibold text-ink">{order.order_code}</span>
        </p>
      </header>

      <PaymentPanel
        orderCode={order.order_code}
        initialStatus={order.status}
        initialExpired={expired}
        snapToken={order.snap_token}
        redirectUrl={order.snap_redirect_url}
        expiresLabel={formatDateTimeWib(order.expires_at)}
        editorHref={`/editor/${order.project_id}`}
        snap={ready ? { jsUrl: midtransUrls().snapJs, clientKey: midtransEnv().NEXT_PUBLIC_MIDTRANS_CLIENT_KEY } : null}
      />

      <dl className="card grid gap-2 p-5 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted">{order.is_lifetime ? "Paket Selamanya" : `Durasi ${order.days} hari`}</dt>
          <dd className="font-semibold">{formatRupiah(order.subtotal)}</dd>
        </div>
        {order.package_discount ? (
          <div className="flex justify-between">
            <dt className="text-muted">Diskon paket</dt>
            <dd className="font-semibold">− {formatRupiah(order.package_discount)}</dd>
          </div>
        ) : null}
        {order.promo_discount ? (
          <div className="flex justify-between">
            <dt className="text-muted">Promo</dt>
            <dd className="font-semibold">− {formatRupiah(order.promo_discount)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between border-t-2 border-dashed border-lavender pt-2">
          <dt className="font-bold">Total</dt>
          <dd className="font-heading text-lg font-extrabold text-primary">{formatRupiah(order.gross_amount)}</dd>
        </div>
      </dl>
    </div>
  );
}
