"use client";

import { useActionState } from "react";
import { updatePassword, type FormState } from "../actions";
import { Alert, Field, SubmitButton } from "@/components/ui/form";

/** Dibuka dari link reset kata sandi (sesi sementara dibuat oleh /auth/confirm). */
export default function ResetPasswordPage() {
  const [state, action] = useActionState<FormState, FormData>(updatePassword, {});

  return (
    <>
      <title>Atur kata sandi · Bukado</title>
      <h1 className="text-4xl font-extrabold text-ink">Kata sandi baru</h1>
      <p className="mt-2 text-muted">Buat kata sandi baru untuk akunmu.</p>
      <div className="card mt-8 p-6 sm:p-8">
        <form action={action} className="grid gap-4" noValidate>
          {state.error ? <Alert tone="error">{state.error}</Alert> : null}
          <Field
            label="Kata sandi baru"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            hint="Minimal 8 karakter."
            error={state.fieldErrors?.password}
          />
          <Field
            label="Ulangi kata sandi"
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            error={state.fieldErrors?.confirm}
          />
          <SubmitButton pendingText="Menyimpan…">Simpan kata sandi</SubmitButton>
        </form>
      </div>
    </>
  );
}
