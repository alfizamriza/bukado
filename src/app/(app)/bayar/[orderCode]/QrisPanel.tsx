"use client";

import { useEffect, useState } from "react";
import { LoadingButton } from "@/components/ui/LoadingButton";
import { Alert } from "@/components/ui/form";
import type { QrisView } from "@/lib/payments/kipay";

type Props = { qris: QrisView; orderCode: string; renewing: boolean; error: string | null; onRenew: () => void };

const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

/** Kode QRIS + nominal persis + sisa waktu. Status lunas diurus polling di PaymentPanel. */
export function QrisPanel({ qris, orderCode, renewing, error, onRenew }: Props) {
  // null sampai komponen aktif di browser, supaya HTML server dan browser sama.
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.ceil((Date.parse(qris.expiresAt) - Date.now()) / 1000)));
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [qris.expiresAt]);

  if (left === 0) {
    return (
      <div className="grid w-full justify-items-center gap-4 px-4">
        <p className="max-w-sm text-muted">Kode QRIS ini sudah habis waktu. Jangan dibayar lagi, buat kode baru untuk melanjutkan.</p>
        <p className="max-w-sm text-sm text-muted">Sudah terlanjur membayar? Tunggu sebentar di halaman ini sampai statusnya berubah.</p>
        {error ? <Alert tone="error">{error}</Alert> : null}
        <LoadingButton className="btn btn-primary" pending={renewing} pendingText="Membuat kode…" onClick={onRenew}>
          Buat kode QRIS baru
        </LoadingButton>
      </div>
    );
  }

  return (
    <div className="grid w-full justify-items-center gap-4 px-4">
      {/* eslint-disable-next-line @next/next/no-img-element -- PNG data URL dari server */}
      <img src={qris.image} alt="Kode QRIS untuk pembayaran" width={280} height={280} className="h-auto w-full max-w-[280px] rounded-2xl border-2 border-lavender bg-white" />
      <div>
        <p className="text-sm text-muted">Bayar tepat</p>
        <p className="font-heading text-3xl font-extrabold text-ink">{rupiah(qris.amount)}</p>
        {qris.uniqueCode > 0 ? <p className="mt-1 text-sm text-muted">Termasuk kode unik {rupiah(qris.uniqueCode)} supaya pembayaranmu dikenali.</p> : null}
      </div>
      <p className="text-sm font-semibold text-ink">
        Berlaku <span className="font-mono tabular-nums">{left === null ? "--:--" : `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`}</span> lagi
      </p>
      <p className="max-w-sm text-sm text-muted">Scan dari aplikasi e-wallet atau bank. Kalau membayar dari HP ini, simpan gambarnya lalu pilih dari galeri di menu scan QRIS.</p>
      <a href={qris.image} download={`QRIS-${orderCode}.png`} className="btn btn-outline px-4 py-2 text-sm">
        Simpan gambar QRIS
      </a>
    </div>
  );
}
