"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, type FormState } from "../actions";
import { Alert, Field, SubmitButton } from "@/components/ui/form";

export function LoginForm({ next, initialError }: { next: string; initialError?: string }) {
  const [state, action] = useActionState<FormState, FormData>(signIn, { error: initialError });

  return (
    <form action={action} className="grid gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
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
      <Field
        label="Kata sandi"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={state.fieldErrors?.password}
      />
      <div className="-mt-1 text-right text-sm">
        <Link href="/lupa-sandi" className="font-bold text-primary hover:underline">
          Lupa kata sandi?
        </Link>
      </div>
      <SubmitButton pendingText="Masuk…">Masuk</SubmitButton>
    </form>
  );
}
