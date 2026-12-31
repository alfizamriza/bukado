"use client";

import { useFormStatus } from "react-dom";
import type { InputHTMLAttributes, ReactNode } from "react";
import { LoadingButton } from "@/components/ui/LoadingButton";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  error?: string;
  hint?: ReactNode;
};

export function Field({ label, name, error, hint, id, ...props }: FieldProps) {
  const inputId = id ?? `f-${name}`;
  const describedBy = error ? `${inputId}-err` : hint ? `${inputId}-hint` : undefined;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={inputId} className="text-sm font-bold text-ink">
        {label}
      </label>
      <input
        id={inputId}
        name={name}
        className={`field ${error ? "border-accent-600" : ""}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...props}
      />
      {error ? (
        <p id={`${inputId}-err`} className="text-sm font-medium text-accent-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function SubmitButton({
  children,
  pendingText = "Memproses…",
  className = "btn btn-primary w-full",
  disabled = false,
}: {
  children: ReactNode;
  pendingText?: string;
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <LoadingButton type="submit" className={className} pending={pending} pendingText={pendingText} disabled={disabled}>
      {children}
    </LoadingButton>
  );
}

export function Alert({ tone, children }: { tone: "error" | "success" | "info"; children: ReactNode }) {
  const styles = {
    error: "bg-accent/10 text-ink ring-accent/40",
    success: "bg-emerald-50 text-emerald-900 ring-emerald-200",
    info: "bg-lavender/50 text-ink ring-lavender",
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-2xl px-4 py-3 text-sm ring-2 ${styles}`}>
      {children}
    </div>
  );
}
