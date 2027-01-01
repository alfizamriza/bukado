import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireUser } from "@/lib/auth";
import { isKipayQrisReady, isPaymentConfigured, kipayEnv } from "@/lib/env.server";
import { formatDateTimeWib, formatRupiah } from "@/lib/format";
import { activeQris } from "@/lib/payments/kipay";
import { isMethodId, methodOptions } from "@/lib/payments/methods";
import { isOrderExpired } from "@/lib/payments/order-status";
import { createClient } from "@/lib/supabase/server";
import type { PaymentForm } from "../actions";
import { KipaySandbox } from "./KipaySandbox";
import { PaymentPanel } from "./PaymentPanel";

export const metadata: Metadata = { title: "Pembayaran", robots: { index: false } };

export default function PayPage({ params }: PageProps<"/bayar/[orderCode]">) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-xl rounded-3xl" />}>
      <Pay params={params} />
    </Suspense>
  );
}

async function Pay({ params }: Pick<PageProps<"/bayar/[orderCode]">, "params">) {
  const { orderCode } = await params;
  const user = await requireUser(`/bayar/${orderCode}`);
  if (!/^BKD-[0-9]{8}-[A-Z0-9]{6,10}$/.test(orderCode)) notFound();

  // Sesi user + RLS: order milik orang lain tidak terbaca → 404.
  const supabase = await createClient();
  const { data: order } = await supabase
    .from("orders")
    .select("order_code, status, gross_amount, package_name, days, is_lifetime, subtotal, package_discount, promo_discount, snap_redirect_url, expires_at, kind, project_id")
    .eq("order_code", orderCode)
    .maybeSingle();
  if (!order) notFound();

  // Query terpisah: halaman tetap jalan walau kolom ini belum ada (migrasi 15).
  const { data: choice } = await supabase.from("orders").select("payment_channels, payment_method").eq("order_code", orderCode).maybeSingle();
  const method = isMethodId(choice?.payment_method) ? choice.payment_method : null;

  const ready = isPaymentConfigured();
  const expired = isOrderExpired(order);
  const kipay = kipayEnv();

  // Buka lagi pembayaran terakhir. QRIS lama dari DOKU (sebelum KiPay) tidak dipakai lagi.
  let initialForm: PaymentForm | null = null;
  if (method === "qris") {
    const qris = order.status === "pending" && !expired ? await activeQris(order.order_code, order.gross_amount) : null;
    if (qris) initialForm = { method, qris };
  } else if (method && order.snap_redirect_url) {
    initialForm = { method, paymentUrl: order.snap_redirect_url };
  }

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
        methods={methodOptions(choice?.payment_channels, isKipayQrisReady())}
        initialForm={initialForm}
        expiresLabel={formatDateTimeWib(order.expires_at)}
        editorHref={`/editor/${order.project_id}`}
        ready={ready}
      />

      {user.role === "admin" && order.status === "pending" && !expired && kipay && !kipay.production ? <KipaySandbox orderCode={order.order_code} /> : null}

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
