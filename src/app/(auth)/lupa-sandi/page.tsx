"use client";

import Link from "next/link";
import { useActionState } from "react";
import { forgotPassword, type FormState } from "../actions";
import { Alert, Field, SubmitButton } from "@/components/ui/form";

export default function ForgotPasswordPage() {
  const [state, action] = useActionState<FormState, FormData>(forgotPassword, {});

  return (
    <>
      <title>Lupa kata sandi · Bukado</title>
      <h1 className="text-4xl font-extrabold text-ink">Lupa kata sandi?</h1>
      <p className="mt-2 text-muted">Masukkan email akunmu. Kami kirim link untuk membuat kata sandi baru.</p>
      <div className="card mt-8 grid gap-5 p-6 sm:p-8">
        {state.success ? (
          <Alert tone="success">{state.success}</Alert>
        ) : (
          <form action={action} className="grid gap-4" noValidate>
            {state.error ? <Alert tone="error">{state.error}</Alert> : null}
            <Field
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              defaultValue={state.values?.email}
              error={state.fieldErrors?.email}
            />
            <SubmitButton pendingText="Mengirim…">Kirim link</SubmitButton>
          </form>
        )}
        <p className="text-center text-sm text-muted">
          Ingat lagi?{" "}
          <Link href="/masuk" className="font-bold text-primary hover:underline">
            Kembali masuk
          </Link>
        </p>
      </div>
    </>
  );
}
