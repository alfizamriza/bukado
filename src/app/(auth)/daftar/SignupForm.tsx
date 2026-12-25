"use client";

import { useActionState } from "react";
import { signUp, type FormState } from "../actions";
import { Alert, Field, SubmitButton } from "@/components/ui/form";

export function SignupForm({ next }: { next: string }) {
  const [state, action] = useActionState<FormState, FormData>(signUp, {});

  if (state.success) {
    return <Alert tone="success">{state.success}</Alert>;
  }

  return (
    <form action={action} className="grid gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      <Field
        label="Nama"
        name="fullName"
        autoComplete="name"
        required
        defaultValue={state.values?.fullName}
        error={state.fieldErrors?.fullName}
      />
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
      <Field
        label="Kata sandi"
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
      <SubmitButton pendingText="Membuat akun…">Buat akun</SubmitButton>
    </form>
  );
}
