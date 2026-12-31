import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { Logo } from "@/components/brand/Logo";
import { signOut } from "@/app/(auth)/actions";
import { getCurrentUser } from "@/lib/auth";

/** Header situs. Bagian status login di-stream di balik Suspense. */
export function SiteHeader({ tone = "light" }: { tone?: "light" | "dark" }) {
  const isLight = tone === "light";
  return (
    <header
      className={`site-header sticky top-0 z-40 ${isLight ? "bg-primary-900/95 text-bg" : "bg-paper/95 text-ink shadow-[0_2px_0_var(--brand-lavender)]"} backdrop-blur`}
    >
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-4 transition-[padding] duration-300 sm:px-6">
        <Logo tone={isLight ? "light" : "dark"} size={32} />
        <nav className={`ml-4 hidden gap-7 font-hand text-xl md:flex ${isLight ? "text-bg" : "text-ink"}`}>
          <Link href="/katalog" className="decoration-primary decoration-wavy underline-offset-4 hover:underline">
            Katalog
          </Link>
          <Link href="/#paket" className="decoration-primary decoration-wavy underline-offset-4 hover:underline">
            Harga
          </Link>
          <Link href="/faq" className="decoration-primary decoration-wavy underline-offset-4 hover:underline">
            Bantuan
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Suspense fallback={<Skeleton dark={!isLight} className="h-10 w-40 rounded-full" />}>
            <UserNav isLight={isLight} />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function UserNav({ isLight }: { isLight: boolean }) {
  let user = null;
  try {
    user = await getCurrentUser();
  } catch {
    user = null; // Supabase belum dikonfigurasi/terjangkau: tampil sebagai tamu.
  }

  if (!user) {
    return (
      <>
        <Link href="/masuk" className={`btn ${isLight ? "btn-ghost" : "btn-outline"} px-4 py-2.5 text-sm`}>
          Masuk
        </Link>
        <Link href="/daftar" className="btn btn-primary px-4 py-2.5 text-sm">
          Daftar
        </Link>
      </>
    );
  }

  const outline = isLight ? "btn-ghost" : "btn-outline";
  return (
    <>
      {/* Desktop & tablet */}
      <div className="hidden items-center gap-2 sm:flex">
        {user.role === "admin" ? (
          <Link href="/admin" className="btn btn-sun px-4 py-2.5 text-sm">
            Admin
          </Link>
        ) : null}
        <Link href="/dashboard" className="btn btn-primary px-4 py-2.5 text-sm">
          Dashboard
        </Link>
        <form action={signOut}>
          <button type="submit" className={`btn ${outline} px-4 py-2.5 text-sm`}>
            Keluar
          </button>
        </form>
      </div>

      {/* HP: satu tombol utama, sisanya di menu agar header tidak terpotong */}
      <div className="flex items-center gap-2 sm:hidden">
        <Link href="/dashboard" className="btn btn-primary px-3.5 py-2 text-sm">
          Dashboard
        </Link>
        <details className="group relative">
          <summary
            aria-label="Menu akun"
            className={`grid h-10 w-10 cursor-pointer list-none place-items-center rounded-full [&::-webkit-details-marker]:hidden ${
              isLight ? "bg-white/15 text-white" : "bg-lavender/60 text-ink"
            }`}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
              <circle cx="5" cy="12" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="19" cy="12" r="2" />
            </svg>
          </summary>
          <div className="absolute right-0 top-12 z-50 grid w-48 gap-1 rounded-2xl bg-white p-2 text-ink shadow-xl ring-1 ring-lavender">
            {user.email ? <p className="truncate px-3 py-1.5 text-xs text-muted">{user.email}</p> : null}
            {user.role === "admin" ? (
              <Link href="/admin" className="rounded-xl px-3 py-2 text-sm font-semibold hover:bg-lavender/50">
                Panel admin
              </Link>
            ) : null}
            <Link href="/dashboard/pembayaran" className="rounded-xl px-3 py-2 text-sm font-semibold hover:bg-lavender/50">
              Riwayat pembayaran
            </Link>
            <form action={signOut}>
              <button type="submit" className="w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-accent-600 hover:bg-accent/10">
                Keluar
              </button>
            </form>
          </div>
        </details>
      </div>
    </>
  );
}
