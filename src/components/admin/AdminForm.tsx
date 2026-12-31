"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import { toast } from "@/lib/toast";
import { LoadingButton } from "@/components/ui/LoadingButton";
import type { AdminActionState } from "@/lib/admin/server";

type Action = (prev: AdminActionState, formData: FormData) => Promise<AdminActionState>;

/**
 * Form admin generik: kirim ke Server Action. Berhasil → toast; gagal → pesan di bawah tombol.
 * `confirm` → minta konfirmasi browser sebelum mengirim (aksi berisiko).
 */
export function AdminForm({
  action,
  children,
  submit = "Simpan",
  pendingText = "Menyimpan…",
  confirm,
  className = "grid gap-3",
  buttonClass = "btn btn-primary px-4 py-2 text-sm",
  inline = false,
  resetOnSuccess = false,
}: {
  action: Action;
  children?: ReactNode;
  submit?: string;
  pendingText?: string;
  confirm?: string;
  className?: string;
  buttonClass?: string;
  inline?: boolean;
  /** Kosongkan form setelah berhasil (form tambah data). */
  resetOnSuccess?: boolean;
}) {
  const [state, formAction, pending] = useActionState<AdminActionState, FormData>(async (prev, fd) => {
    const result = await action(prev, fd);
    // Di sini, bukan di effect: form hapus sudah lenyap dari halaman saat hasilnya tampil.
    if (result?.ok) toast(result.message);
    return result;
  }, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state?.ok) formRef.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={formRef}
      className={className}
      aria-busy={pending}
      // Kirim manual agar isian TIDAK otomatis dikosongkan React saat aksi gagal.
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
    >
      {children}
      <div className={`flex flex-wrap items-center gap-3 ${inline ? "" : "pt-1"}`}>
        <LoadingButton type="submit" className={buttonClass} pending={pending} pendingText={pendingText}>
          {submit}
        </LoadingButton>
        {state && !state.ok ? (
          <span role="alert" className="text-sm font-medium text-accent-600">
            {state.error}
          </span>
        ) : null}
      </div>
    </form>
  );
}
