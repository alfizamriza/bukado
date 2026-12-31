"use client";

import { useActionState } from "react";
import { MEDIA_RETENTION_DAYS } from "@/lib/projects/retention";
import { Alert, SubmitButton } from "@/components/ui/form";
import { claimFreeTemplate } from "../actions";

export function FreeClaim({ slug, freeDays, existingProjectId }: { slug: string; freeDays: number | null; existingProjectId: string | null }) {
  const [state, action] = useActionState(claimFreeTemplate, null);
  return (
    <form action={action} className="card grid max-w-xl gap-4 p-6">
      <input type="hidden" name="slug" value={slug} />
      <p className="inline-block w-max rounded-full bg-emerald-100 px-3 py-1 text-sm font-extrabold text-emerald-800">Gratis</p>
      <h2 className="font-heading text-2xl font-extrabold">{existingProjectId ? "Kamu sudah punya projek dari template ini" : "Pakai template ini tanpa bayar"}</h2>
      <ul className="grid list-disc gap-1.5 pl-5 text-sm text-muted">
        <li>Editor langsung terbuka, tanpa pembayaran.</li>
        <li>
          {freeDays ? (
            <>
              Masa aktif <b className="text-ink">{freeDays} hari</b>, dihitung sejak pertama kali Publish (otomatis berjalan bila 30 hari belum publish). Bisa diperpanjang dengan bayar. Foto dihapus permanen {MEDIA_RETENTION_DAYS} hari setelah masa aktif habis.
            </>
          ) : (
            <>
              Link aktif <b className="text-ink">selamanya</b>.
            </>
          )}
        </li>
        <li>Satu projek gratis per akun untuk template ini.</li>
      </ul>
      {state?.error ? <Alert tone="error">{state.error}</Alert> : null}
      <SubmitButton className="btn btn-primary" pendingText="Menyiapkan editor…">
        {existingProjectId ? "Buka editor" : "Gunakan gratis"}
      </SubmitButton>
    </form>
  );
}
