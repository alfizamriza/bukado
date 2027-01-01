"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import { LoadingButton } from "@/components/ui/LoadingButton";
import { ActiveRules } from "@/components/payments/ActiveRules";
import { Alert } from "@/components/ui/form";
import { formatRupiah } from "@/lib/format";
import { MIN_TOTAL, quotePrice, type CustomRules, type PricingPackage, type PricingPromo, type Selection } from "@/lib/pricing";
import { checkPromo, createOrder, type OrderFormState } from "../actions";

type Props = {
  slug: string;
  template: { effectivePricePerDay: number; pricePerDay: number; promoPercent: number; lifetimePrice: number | null };
  packages: PricingPackage[];
  rules: CustomRules;
  paymentReady: boolean;
  /** Diisi untuk perpanjangan projek yang sudah ada. */
  extendProjectId?: string;
};

const DEFAULT_CUSTOM_DAYS = 14;

export function BuyForm({ slug, template, packages, rules, paymentReady, extendProjectId }: Props) {
  const [state, formAction, submitting] = useActionState<OrderFormState, FormData>(createOrder, {});
  const popular = packages.find((p) => p.durationDays === 30) ?? packages[0];
  const [selected, setSelected] = useState<string>(popular ? `pkg:${popular.id}` : "custom");
  const [daysInput, setDaysInput] = useState(String(DEFAULT_CUSTOM_DAYS));
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<PricingPromo | null>(null);
  const [promoMsg, setPromoMsg] = useState<string | null>(null);
  const [checking, startCheck] = useTransition();
  const [, startSubmit] = useTransition();
  const [agree, setAgree] = useState(false);

  const days = Number(daysInput);
  const selection: Selection | null = useMemo(() => {
    if (selected === "custom") return { type: "custom", days };
    const pkg = packages.find((p) => `pkg:${p.id}` === selected);
    return pkg ? { type: "package", pkg } : null;
  }, [selected, days, packages]);

  const result = selection ? quotePrice(template, selection, rules, promo) : null;
  const quote = result?.ok ? result.quote : null;

  const optionPrice = (sel: Selection) => {
    const r = quotePrice(template, sel, rules, null);
    return r.ok ? r.quote : null;
  };

  const applyPromo = () => {
    setPromoMsg(null);
    startCheck(async () => {
      const res = await checkPromo({ slug, code: promoInput });
      if (res.ok) {
        setPromo(res.promo);
        setPromoInput(res.promo.code);
      } else {
        setPromo(null);
        setPromoMsg(res.error);
      }
    });
  };

  return (
    <form
      // Submit manual (bukan action={...}) supaya React tidak me-reset form setelah
      // server action mengembalikan error — pilihan paket & centang tetap utuh.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startSubmit(() => formAction(fd));
      }}
      className="grid gap-8 lg:grid-cols-[1.4fr_1fr]"
    >
      <input type="hidden" name="slug" value={slug} />
      {extendProjectId ? <input type="hidden" name="projectId" value={extendProjectId} /> : null}
      <input type="hidden" name="selection" value={selected} />
      {selected === "custom" ? <input type="hidden" name="days" value={daysInput} /> : null}
      {promo ? <input type="hidden" name="promo" value={promo.code} /> : null}

      {/* ---------- Pilihan paket ---------- */}
      <fieldset className="grid gap-4">
        <legend className="mb-3 font-heading text-xl font-extrabold">1. Pilih durasi</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {packages.map((p) => {
            const q = optionPrice({ type: "package", pkg: p });
            const id = `pkg:${p.id}`;
            const active = selected === id;
            const best = p.id === popular?.id;
            return (
              <label
                key={p.id}
                className={`relative cursor-pointer rounded-3xl p-5 transition ${
                  active
                    ? p.isLifetime
                      ? "bg-paper shadow-[0_6px_0_var(--brand-sun-600)] ring-4 ring-sun"
                      : "bg-primary text-white shadow-[0_6px_0_var(--brand-primary-900)]"
                    : "bg-white shadow-[0_6px_0_var(--brand-lavender)] hover:-translate-y-1"
                }`}
              >
                <input type="radio" name="_pkg" className="sr-only" checked={active} onChange={() => setSelected(id)} />
                {p.discountPercent > 0 ? (
                  <span className="absolute right-4 top-4 rounded-full bg-accent px-2.5 py-0.5 font-heading text-xs font-extrabold text-ink">-{p.discountPercent}%</span>
                ) : null}
                {best && !active ? <span className="text-xs font-bold uppercase tracking-widest text-accent-600">Paling populer</span> : null}
                <span className={`block font-heading text-3xl font-extrabold ${active && !p.isLifetime ? "text-white" : "text-primary"}`}>
                  {p.name}
                </span>
                {q ? (
                  <span className="mt-3 block">
                    {q.packageDiscount > 0 ? (
                      <span className={`block text-sm line-through ${active && !p.isLifetime ? "text-white/60" : "text-muted"}`}>{formatRupiah(q.subtotal)}</span>
                    ) : null}
                    <span className="font-heading text-2xl font-extrabold">{formatRupiah(q.total)}</span>
                    <span className={`ml-1 text-sm ${active && !p.isLifetime ? "text-white/75" : "text-muted"}`}>{p.isLifetime ? "sekali bayar" : `/ ${p.durationDays} hari`}</span>
                  </span>
                ) : (
                  <span className="mt-3 block text-sm">Tidak tersedia</span>
                )}
              </label>
            );
          })}

          {rules.isActive ? (
            <label
              className={`relative cursor-pointer rounded-3xl p-5 transition sm:col-span-2 ${
                selected === "custom" ? "bg-white ring-4 ring-primary shadow-[0_6px_0_var(--brand-primary-900)]" : "bg-white shadow-[0_6px_0_var(--brand-lavender)] hover:-translate-y-1"
              }`}
            >
              <input type="radio" name="_pkg" className="sr-only" checked={selected === "custom"} onChange={() => setSelected("custom")} />
              <span className="block font-heading text-2xl font-extrabold text-primary">Atur sendiri</span>
              <span className="text-sm text-muted">
                {formatRupiah(template.effectivePricePerDay)} per hari{rules.discountPercent ? `, diskon ${rules.discountPercent}%` : ""}. Minimal {rules.minDays} hari.
              </span>
              {selected === "custom" ? (
                <span className="mt-3 flex flex-wrap items-center gap-3">
                  <span className="flex items-center gap-2">
                    <input
                      type="number"
                      inputMode="numeric"
                      min={rules.minDays}
                      max={rules.maxDays ?? undefined}
                      step={1}
                      value={daysInput}
                      onChange={(e) => setDaysInput(e.target.value)}
                      className="field w-28 text-center text-lg font-bold"
                      aria-label="Jumlah hari"
                    />
                    <span className="font-bold">hari</span>
                  </span>
                  {quote && selected === "custom" ? <span className="font-heading text-xl font-extrabold">{formatRupiah(quote.total)}</span> : null}
                </span>
              ) : null}
            </label>
          ) : null}
        </div>
        {template.promoPercent ? (
          <p className="text-sm text-muted">
            Harga sudah termasuk promo katalog {template.promoPercent}% (normal {formatRupiah(template.pricePerDay)}/hari).
          </p>
        ) : null}
      </fieldset>

      {/* ---------- Ringkasan ---------- */}
      <aside className="card grid h-fit gap-5 p-6 lg:sticky lg:top-24">
        <h2 className="font-heading text-xl font-extrabold">2. Ringkasan</h2>

        <div className="grid gap-2">
          <label htmlFor="promo-input" className="text-sm font-bold">
            Kode promo
          </label>
          <div className="flex gap-2">
            <input
              id="promo-input"
              value={promoInput}
              onChange={(e) => {
                setPromoInput(e.target.value);
                if (promo) setPromo(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (promoInput.trim()) applyPromo();
                }
              }}
              placeholder="Opsional"
              maxLength={30}
              autoCapitalize="characters"
              className="field uppercase"
            />
            <LoadingButton className="btn btn-outline shrink-0 px-4" onClick={applyPromo} pending={checking} pendingText="Cek…" disabled={!promoInput.trim()}>
              Pakai
            </LoadingButton>
          </div>
          {promoMsg ? <p className="text-sm font-medium text-accent-600">{promoMsg}</p> : null}
          {promo && result?.ok && result.promoError ? <p className="text-sm font-medium text-accent-600">{result.promoError}</p> : null}
          {promo && quote?.promo ? (
            <p className="text-sm font-medium text-emerald-700">
              Kode {promo.code} dipakai ✓{" "}
              <button
                type="button"
                className="ml-1 text-muted underline"
                onClick={() => {
                  setPromo(null);
                  setPromoInput("");
                }}
              >
                hapus
              </button>
            </p>
          ) : null}
        </div>

        <dl className="grid gap-2 border-y-2 border-dashed border-lavender py-4 text-sm">
          {quote ? (
            <>
              <Row label={quote.isLifetime ? "Paket Selamanya" : `${quote.days} hari × ${formatRupiah(quote.pricePerDay)}`} value={formatRupiah(quote.subtotal)} />
              {quote.packageDiscount ? <Row label="Diskon paket" value={`− ${formatRupiah(quote.packageDiscount)}`} /> : null}
              {quote.promoDiscount ? <Row label={`Promo ${quote.promo?.code}`} value={`− ${formatRupiah(quote.promoDiscount)}`} /> : null}
              <div className="mt-2 flex items-baseline justify-between">
                <dt className="font-bold">Total</dt>
                <dd className="font-heading text-3xl font-extrabold text-primary">{formatRupiah(quote.total)}</dd>
              </div>
            </>
          ) : (
            <p className="text-accent-600">{result && !result.ok ? result.error : `Total minimal ${formatRupiah(MIN_TOTAL)}.`}</p>
          )}
        </dl>

        <ActiveRules className="rounded-2xl bg-lavender/40 p-4" extend={Boolean(extendProjectId)} />

        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" name="agree" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 accent-[var(--brand-primary)]" />
          <span>
            <b>Saya mengerti</b> aturan masa aktif di atas.
          </span>
        </label>

        {state.error ? <Alert tone="error">{state.error}</Alert> : null}
        {!paymentReady ? <Alert tone="info">Pembayaran belum dikonfigurasi (kunci DOKU belum diisi).</Alert> : null}

        <LoadingButton
          type="submit"
          className="btn btn-primary w-full text-base disabled:cursor-not-allowed disabled:opacity-50"
          pending={submitting}
          pendingText="Menyiapkan pembayaran…"
          disabled={!agree || !quote || !paymentReady}
        >
          {quote ? `Bayar ${formatRupiah(quote.total)}` : "Bayar"}
        </LoadingButton>
        {!agree ? <p className="-mt-3 text-center text-xs text-muted">Centang &ldquo;Saya mengerti&rdquo; untuk melanjutkan.</p> : null}
        <p className="-mt-2 text-center text-xs text-muted">Metode pembayaran (QRIS, e-wallet, atau transfer bank) dipilih di langkah berikutnya. Diproses oleh mitra pembayaran kami.</p>
      </aside>
    </form>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
