"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { METHODS, type MethodId, type MethodOption } from "@/lib/payments/methods";
import type { OrderStatus } from "@/lib/supabase/database.types";
import { chooseMethod, getOrderStatus, type PaymentForm } from "../actions";
import { DokuFrame } from "./DokuFrame";
import { MethodPicker } from "./MethodPicker";
import { QrisPanel } from "./QrisPanel";

type Props = {
  orderCode: string;
  initialStatus: OrderStatus;
  initialExpired: boolean;
  methods: MethodOption[];
  /** null = pelanggan belum memilih metode. */
  initialForm: PaymentForm | null;
  /** Sudah diformat di server (WIB). */
  expiresLabel: string;
  /** Tujuan tombol setelah lunas. */
  editorHref: string;
  ready: boolean;
};

/**
 * Pilih metode, lalu QRIS KiPay atau form DOKU di halaman ini + status pembayaran. Status diambil dengan
 * polling ke server (DB diisi notifikasi DOKU/KiPay atau cek status di server),
 * BUKAN dari redirect browser yang bisa dipalsukan.
 */
export function PaymentPanel({ orderCode, initialStatus, initialExpired, methods, initialForm, expiresLabel, editorHref, ready }: Props) {
  const [status, setStatus] = useState<OrderStatus>(initialStatus);
  const [expired, setExpired] = useState(initialExpired);

  const [form, setForm] = useState<PaymentForm | null>(initialForm);
  const [picking, setPicking] = useState(!initialForm);
  const [changed, setChanged] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [opening, startOpening] = useTransition();

  const choose = (id: MethodId) => {
    setError(null);
    startOpening(async () => {
      const res = await chooseMethod(orderCode, id).catch(() => ({ ok: false as const, error: "Gagal membuka pembayaran. Periksa koneksi lalu coba lagi." }));
      if (!res.ok) {
        setError(res.error);
        return;
      }
      // QR baru untuk metode yang sama punya peringatannya sendiri di QrisPanel.
      setChanged(form !== null && form.method !== res.method);
      setForm(res);
      setPicking(false);
    });
  };

  const pending = status === "pending" && !expired;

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
    <section className="card grid justify-items-center gap-4 overflow-hidden py-6 text-center sm:px-6" aria-live="polite">
      <h2 className="text-2xl font-extrabold text-ink">{picking || !form ? "Pilih metode pembayaran" : `Bayar dengan ${METHODS[form.method].label}`}</h2>
      <p className="max-w-sm px-4 text-sm text-muted">
        Bayar sebelum {expiresLabel} WIB. Setelah membayar, halaman ini otomatis berubah saat pembayaran kami terima.
      </p>
      {!ready ? (
        <p className="text-sm text-accent-600">Pembayaran belum bisa dibuka (konfigurasi DOKU belum lengkap).</p>
      ) : picking || !form ? (
        <MethodPicker
          options={methods}
          pending={opening}
          error={error}
          onChoose={choose}
          onCancel={
            form
              ? () => {
                  setError(null);
                  setPicking(false);
                }
              : undefined
          }
        />
      ) : (
        <>
          <button type="button" className="btn btn-outline px-4 py-2 text-sm" onClick={() => setPicking(true)}>
            Ganti metode
          </button>
          {changed ? <p className="max-w-sm px-4 text-sm font-medium text-accent-600">Jangan pakai kode atau nomor bayar dari metode sebelumnya.</p> : null}
          {form.method === "qris" ? (
            <QrisPanel key={form.qris.trxId} qris={form.qris} orderCode={orderCode} renewing={opening} error={error} onRenew={() => choose("qris")} />
          ) : (
            <>
              <DokuFrame key={form.paymentUrl} paymentUrl={form.paymentUrl} />
              <p className="text-sm text-muted">
                Form tidak muncul?{" "}
                <a href={form.paymentUrl} className="font-semibold text-primary underline" rel="noopener noreferrer">
                  Buka di halaman DOKU
                </a>
              </p>
            </>
          )}
        </>
      )}
      <p className="px-4 text-xs text-muted">{picking || !form ? "Pembayaran diproses oleh mitra pembayaran kami." : `Pembayaran diproses oleh ${form.method === "qris" ? "KiPay" : "DOKU"}.`}</p>
    </section>
  );
}
