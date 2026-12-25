"use client";

import Link from "next/link";
import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/brand/Logo";
import type { OrderStatus } from "@/lib/supabase/database.types";
import { getOrderStatus } from "../actions";

type SnapCallbacks = {
  onSuccess?: () => void;
  onPending?: () => void;
  onError?: () => void;
  onClose?: () => void;
};
declare global {
  interface Window {
    snap?: { pay: (token: string, callbacks?: SnapCallbacks) => void };
  }
}

type Props = {
  orderCode: string;
  initialStatus: OrderStatus;
  initialExpired: boolean;
  snapToken: string | null;
  redirectUrl: string | null;
  /** Sudah diformat di server (WIB). */
  expiresLabel: string;
  /** Tujuan tombol setelah lunas. */
  editorHref: string;
  snap: { jsUrl: string; clientKey: string } | null;
};

/**
 * Popup Snap + status pembayaran. Status diambil dengan polling ke server
 * (DB diisi webhook / cek status Midtrans di server), BUKAN dari callback Snap
 * di browser yang bisa dipalsukan.
 */
export function PaymentPanel({ orderCode, initialStatus, initialExpired, snapToken, redirectUrl, expiresLabel, editorHref, snap }: Props) {
  const [status, setStatus] = useState<OrderStatus>(initialStatus);
  const [expired, setExpired] = useState(initialExpired);
  const [snapReady, setSnapReady] = useState(false);
  const [waiting, setWaiting] = useState(false); // user sudah menyelesaikan langkah di Snap
  const autoOpened = useRef(false);

  const pending = status === "pending" && !expired;

  const openSnap = useCallback(() => {
    if (!snapToken || !window.snap) return;
    window.snap.pay(snapToken, {
      onSuccess: () => setWaiting(true),
      onPending: () => setWaiting(true),
      onError: () => setWaiting(false),
      onClose: () => undefined,
    });
  }, [snapToken]);

  // Buka Snap otomatis sekali saat skrip siap.
  useEffect(() => {
    if (snapReady && pending && !autoOpened.current) {
      autoOpened.current = true;
      openSnap();
    }
  }, [snapReady, pending, openSnap]);

  // Polling status order selama masih menunggu.
  useEffect(() => {
    if (!pending) return;
    let stopped = false;
    let delay = 3000;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      const res = await getOrderStatus(orderCode).catch(() => null);
      if (stopped) return;
      if (res) {
        setStatus(res.status);
        setExpired(res.expired);
        if (res.status !== "pending" || res.expired) return;
      }
      delay = Math.min(delay * 1.25, 15_000);
      timer = setTimeout(tick, delay);
    };
    timer = setTimeout(tick, delay);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [pending, orderCode]);

  if (status === "paid") {
    return (
      <section className="card grid justify-items-center gap-4 px-6 py-10 text-center" aria-live="polite">
        <div className="animate-bounce">
          <LogoMark size={84} />
        </div>
        <h2 className="text-3xl font-extrabold text-ink">Pembayaran lunas! 🎉</h2>
        <p className="max-w-sm text-muted">Terima kasih. Projekmu sudah aktif untuk diedit. Masa aktif baru berjalan saat kamu klik Publish.</p>
        <Link href={editorHref} className="btn btn-primary">
          Mulai edit
        </Link>
      </section>
    );
  }

  if (!pending) {
    const label = expired || status === "expired" ? "Waktu pembayaran habis" : status === "cancelled" ? "Pembayaran dibatalkan" : status === "refunded" ? "Pembayaran dikembalikan" : "Pembayaran gagal";
    return (
      <section className="card grid justify-items-center gap-4 px-6 py-10 text-center" aria-live="polite">
        <p className="text-5xl" aria-hidden="true">
          ⌛
        </p>
        <h2 className="text-2xl font-extrabold text-ink">{label}</h2>
        <p className="max-w-sm text-muted">Tidak ada dana yang ditagih untuk pesanan ini. Silakan buat pesanan baru.</p>
        <Link href="/katalog" className="btn btn-sun">
          Pilih template lagi
        </Link>
      </section>
    );
  }

  return (
    <section className="card grid justify-items-center gap-4 px-6 py-10 text-center" aria-live="polite">
      {snap ? <Script src={snap.jsUrl} data-client-key={snap.clientKey} strategy="afterInteractive" onReady={() => setSnapReady(true)} /> : null}
      <span className="relative grid h-16 w-16 place-items-center" aria-hidden="true">
        <span className="absolute inset-0 animate-ping rounded-full bg-lavender" />
        <LogoMark size={56} />
      </span>
      <h2 className="text-2xl font-extrabold text-ink">{waiting ? "Menunggu konfirmasi pembayaran…" : "Selesaikan pembayaran"}</h2>
      <p className="max-w-sm text-sm text-muted">
        {waiting
          ? "Biasanya hanya beberapa detik. Halaman ini otomatis berubah saat pembayaran kami terima."
          : `Bayar sebelum ${expiresLabel} WIB.`}
      </p>
      {snap && snapToken ? (
        <button type="button" className="btn btn-primary" onClick={openSnap} disabled={!snapReady}>
          {snapReady ? (waiting ? "Buka lagi jendela pembayaran" : "Bayar sekarang") : "Memuat pembayaran…"}
        </button>
      ) : (
        <p className="text-sm text-accent-600">Pembayaran belum bisa dibuka (konfigurasi Midtrans belum lengkap).</p>
      )}
      {redirectUrl ? (
        <a href={redirectUrl} className="text-sm font-semibold text-primary underline" rel="noopener noreferrer">
          Buka di halaman Midtrans
        </a>
      ) : null}
    </section>
  );
}
