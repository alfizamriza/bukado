import Link from "next/link";
import type { ReactNode } from "react";
import { Doodle } from "@/components/meja/Doodle";

/** Halaman pemberitahuan berbranding Bukado untuk link hadiah (berakhir, segera hadir). */
export function GiftNotice({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center bg-primary-900 px-4 text-center text-bg">
      <div className="grid max-w-md justify-items-center gap-5">
        <div className="sheet paper-grid grid h-32 w-32 rotate-[-6deg] place-items-center text-[var(--brand-primary)]">
          <Doodle name="kado" className="h-20 w-20" />
        </div>
        <h1 className="text-5xl sm:text-6xl">{title}</h1>
        <div className="text-bg/85">{children}</div>
        <div className="flex flex-wrap justify-center gap-2">
          {actions}
          <Link href="/" className="btn btn-primary">
            Buat kado digital sendiri
          </Link>
        </div>
        <p className="text-xs text-bg/70">Bukado · Scan, buka, senyum.</p>
      </div>
    </main>
  );
}
