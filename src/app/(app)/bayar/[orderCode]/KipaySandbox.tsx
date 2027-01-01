"use client";

import { useState, useTransition } from "react";
import { LoadingButton } from "@/components/ui/LoadingButton";
import { Alert } from "@/components/ui/form";
import { checkKipay, createKipayQr, simulateKipay, type KipayQr } from "../kipay-actions";

type Busy = "create" | "simulate" | "check";
type Note = { tone: "error" | "success" | "info"; text: string };

/** Panel uji QRIS KiPay Sandbox. Hanya dirender untuk admin; aksinya tetap dicek di server. */
export function KipaySandbox({ orderCode }: { orderCode: string }) {
  const [qr, setQr] = useState<KipayQr | null>(null);
  const [note, setNote] = useState<Note | null>(null);
  const [busy, setBusy] = useState<Busy | null>(null);
  const [pending, start] = useTransition();

  const run = (kind: Busy, action: () => Promise<Note | null>) => {
    setBusy(kind);
    setNote(null);
    start(async () => {
      setNote(await action().catch((): Note => ({ tone: "error", text: "Gagal terhubung ke server. Coba lagi." })));
      setBusy(null);
    });
  };

  const create = () =>
    run("create", async () => {
      const res = await createKipayQr(orderCode);
      if (!res.ok) return { tone: "error", text: res.error };
      setQr({ trxId: res.trxId, amount: res.amount, qr: res.qr });
      return null;
    });

  const simulate = (trxId: string) =>
    run("simulate", async () => {
      const res = await simulateKipay(orderCode, trxId);
      return res.ok
        ? { tone: "info", text: "Simulasi terkirim. Bila webhook sudah dipasang, halaman ini berubah lunas dalam beberapa detik. Bila tidak berubah, klik Cek status." }
        : { tone: "error", text: res.error };
    });

  const check = (trxId: string) =>
    run("check", async () => {
      const res = await checkKipay(orderCode, trxId);
      if (!res.ok) return { tone: "error", text: res.error };
      return { tone: res.paid ? "success" : "info", text: res.message };
    });

  return (
    <section className="card grid justify-items-center gap-4 p-6 text-center">
      <h2 className="text-xl font-extrabold text-ink">Uji QRIS KiPay (Sandbox)</h2>
      <p className="max-w-sm text-sm text-muted">Hanya admin yang melihat bagian ini. Jangan scan atau bayar kode QR ini dengan uang sungguhan.</p>
      {qr ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- SVG data URL dari server */}
          <img src={qr.qr} alt="Kode QRIS uji" width={240} height={240} className="rounded-xl border-2 border-lavender bg-white" />
          <p className="text-sm text-muted">
            <span className="block text-2xl font-extrabold text-ink">Rp {qr.amount.toLocaleString("id-ID")}</span>
            Termasuk kode unik · <span className="font-mono">{qr.trxId}</span>
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <LoadingButton className="btn btn-primary" pending={pending && busy === "simulate"} pendingText="Mengirim…" disabled={pending} onClick={() => simulate(qr.trxId)}>
              Simulasikan bayar
            </LoadingButton>
            <LoadingButton className="btn btn-outline" pending={pending && busy === "check"} pendingText="Memeriksa…" disabled={pending} onClick={() => check(qr.trxId)}>
              Cek status
            </LoadingButton>
          </div>
        </>
      ) : null}
      {note ? (
        <div className="w-full text-left" aria-live="polite">
          <Alert tone={note.tone}>{note.text}</Alert>
        </div>
      ) : null}
      <LoadingButton className={qr ? "text-sm font-semibold text-primary underline" : "btn btn-sun"} pending={pending && busy === "create"} pendingText="Membuat QRIS…" disabled={pending} onClick={create}>
        {qr ? "Buat QRIS baru" : "Buat QRIS uji"}
      </LoadingButton>
    </section>
  );
}
