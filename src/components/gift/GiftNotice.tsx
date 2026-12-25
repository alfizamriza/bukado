import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand/Logo";

/** Halaman pemberitahuan berbranding Bukado untuk link hadiah (berakhir, segera hadir). */
export function GiftNotice({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center bg-primary bg-dots px-4 text-center text-white">
      <div className="grid max-w-md justify-items-center gap-5">
        <div className="grid h-32 w-32 rotate-[-6deg] place-items-center rounded-[2rem] bg-white shadow-[0_10px_0_var(--brand-primary-900)]">
          <LogoMark size={76} />
        </div>
        <h1 className="title-shadow text-4xl font-extrabold sm:text-5xl">{title}</h1>
        <div className="text-white/85">{children}</div>
        <div className="flex flex-wrap justify-center gap-2">
          {actions}
          <Link href="/" className="btn btn-sun">
            Buat kado digital sendiri
          </Link>
        </div>
        <p className="text-xs text-white/60">Bukado · Scan, buka, senyum.</p>
      </div>
    </main>
  );
}
