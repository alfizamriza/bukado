import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import { signOut } from "@/app/(auth)/actions";
import { getCurrentUser } from "@/lib/auth";

/** Header situs. Bagian status login di-stream di balik Suspense. */
export function SiteHeader({ tone = "light" }: { tone?: "light" | "dark" }) {
  const isLight = tone === "light";
  return (
    <header
      className={`sticky top-0 z-40 ${isLight ? "bg-primary-900/90 text-white" : "bg-white/90 text-ink shadow-[0_2px_0_var(--brand-lavender)]"} backdrop-blur`}
    >
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
        <Logo tone={isLight ? "light" : "dark"} size={32} />
        <nav className={`ml-4 hidden gap-5 text-sm font-medium md:flex ${isLight ? "text-white/85" : "text-muted"}`}>
          <Link href="/katalog" className="hover:text-sun">
            Katalog
          </Link>
          <Link href="/#paket" className="hover:text-sun">
            Harga
          </Link>
          <Link href="/bantuan" className="hover:text-sun">
            Bantuan
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Suspense fallback={<div className="h-10 w-40 animate-pulse rounded-full bg-white/20" aria-hidden="true" />}>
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
        <Link href="/daftar" className="btn btn-sun px-4 py-2.5 text-sm">
          Daftar
        </Link>
      </>
    );
  }

  return (
    <>
      {user.role === "admin" ? (
        <Link href="/admin" className="btn btn-pink px-4 py-2.5 text-sm">
          Admin
        </Link>
      ) : null}
      <Link href="/dashboard" className="btn btn-sun px-4 py-2.5 text-sm">
        Dashboard
      </Link>
      <form action={signOut}>
        <button type="submit" className={`btn ${isLight ? "btn-ghost" : "btn-outline"} px-4 py-2.5 text-sm`}>
          Keluar
        </button>
      </form>
    </>
  );
}
