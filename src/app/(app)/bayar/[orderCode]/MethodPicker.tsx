"use client";

import { useState, type ReactNode } from "react";
import { LoadingButton } from "@/components/ui/LoadingButton";
import { Alert } from "@/components/ui/form";
import type { MethodId, MethodOption } from "@/lib/payments/methods";

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const ICONS: Record<MethodId, ReactNode> = {
  qris: icon("M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 20h2M20 18v2h-2"),
  ewallet: icon("M4 7a2 2 0 0 1 2-2h11v3M4 7v10a2 2 0 0 0 2 2h14V8H6a2 2 0 0 1-2-1zM16 13.5h.01"),
  bank: icon("M3 10l9-6 9 6zM5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"),
  lainnya: icon("M3 6h18v12H3zM3 10h18M7 15h3"),
};

type Props = {
  options: MethodOption[];
  pending: boolean;
  error: string | null;
  onChoose: (id: MethodId) => void;
  /** Ada bila pelanggan sedang mengganti metode: kembali ke form yang sudah dibuka. */
  onCancel?: () => void;
};

/** Pilih jenis metode dulu: QRIS dibuka di halaman ini, jenis lain lewat form DOKU. */
export function MethodPicker({ options, pending, error, onChoose, onCancel }: Props) {
  const [selected, setSelected] = useState<MethodId | null>(null);

  return (
    <form
      className="grid w-full gap-4 px-4 text-left sm:px-0"
      onSubmit={(e) => {
        e.preventDefault();
        if (selected) onChoose(selected);
      }}
    >
      <fieldset className="grid gap-3" disabled={pending}>
        <legend className="sr-only">Metode pembayaran</legend>
        {options.map((o) => (
          <label
            key={o.id}
            className={`flex items-center gap-4 rounded-2xl border-2 p-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${
              !o.available ? "cursor-not-allowed border-lavender opacity-60" : selected === o.id ? "cursor-pointer border-primary bg-white" : "cursor-pointer border-lavender bg-white hover:border-sun-600"
            }`}
          >
            <span className={selected === o.id ? "text-primary" : "text-ink"}>{ICONS[o.id]}</span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-bold text-ink">
                {o.label}
                {o.recommended ? <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-white">Direkomendasikan</span> : null}
              </span>
              <span className="block text-sm text-muted">{o.hint}</span>
            </span>
            <input
              type="radio"
              name="metode"
              value={o.id}
              checked={selected === o.id}
              disabled={!o.available}
              onChange={() => setSelected(o.id)}
              className="h-5 w-5 shrink-0 accent-primary"
            />
          </label>
        ))}
      </fieldset>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <LoadingButton type="submit" className="btn btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50" pending={pending} pendingText="Menyiapkan pembayaran…" disabled={!selected}>
        Lanjut bayar
      </LoadingButton>
      {onCancel ? (
        <button type="button" className="text-sm font-semibold text-primary underline" onClick={onCancel} disabled={pending}>
          Kembali ke pembayaran sebelumnya
        </button>
      ) : null}
    </form>
  );
}
