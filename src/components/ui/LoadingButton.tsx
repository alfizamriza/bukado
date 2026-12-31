import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Spinner() {
  return <span className="spinner" aria-hidden="true" />;
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { pending: boolean; pendingText: ReactNode };

/** Tombol dengan keadaan memuat: spinner + teks proses, dan tidak bisa diklik dua kali. */
export function LoadingButton({ pending, pendingText, disabled, children, type = "button", ...props }: Props) {
  return (
    <button {...props} type={type} disabled={pending || disabled} aria-busy={pending}>
      {pending ? (
        <>
          <Spinner />
          {pendingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}
