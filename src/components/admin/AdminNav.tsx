"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { signOut } from "@/app/(auth)/actions";
import { LogoMark, Wordmark } from "@/components/brand/Logo";

type Item = { href: string; label: string; icon: ReactNode };

/* Ikon garis 24×24 (stroke mengikuti currentColor). */
const icon = (d: string) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: "Ikhtisar",
    items: [{ href: "/admin", label: "Ringkasan", icon: icon("M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z") }],
  },
  {
    title: "Penjualan",
    items: [
      { href: "/admin/transaksi", label: "Transaksi", icon: icon("M3 7h18M3 12h18M3 17h11M17 15l2 2 3-4") },
      { href: "/admin/link", label: "Link kado", icon: icon("M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1") },
      { href: "/admin/promo", label: "Promo", icon: icon("M20 12l-8 8-9-9V3h8zM7.5 7.5h.01") },
    ],
  },
  {
    title: "Katalog",
    items: [
      { href: "/admin/template", label: "Template", icon: icon("M4 4h16v6H4zM4 14h7v6H4zM15 14h5v6h-5z") },
      { href: "/admin/kategori", label: "Kategori", icon: icon("M4 6h16M4 12h10M4 18h6") },
      { href: "/admin/paket", label: "Paket harga", icon: icon("M21 8l-9-5-9 5 9 5zM3 8v8l9 5 9-5V8M12 13v8") },
      { href: "/admin/musik", label: "Musik", icon: icon("M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z") },
    ],
  },
  {
    title: "Sistem",
    items: [
      { href: "/admin/pengguna", label: "Pengguna", icon: icon("M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 20v-1a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75") },
      { href: "/admin/foto", label: "Hapus foto", icon: icon("M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5") },
      { href: "/admin/log", label: "Log aktivitas", icon: icon("M12 8v4l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z") },
    ],
  },
];

const ALL = GROUPS.flatMap((g) => g.items);
const isActive = (path: string, href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`));

function NavList({ path, onNavigate }: { path: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Menu admin" className="grid gap-5">
      {GROUPS.map((g) => (
        <div key={g.title} className="grid gap-1">
          <p className="px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-white/45">{g.title}</p>
          <ul className="grid gap-0.5">
            {g.items.map((it) => {
              const active = isActive(path, it.href);
              return (
                <li key={it.href}>
                  <Link
                    href={it.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] transition-colors ${
                      active ? "bg-white font-bold text-ink shadow-sm" : "font-medium text-white/75 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className={active ? "text-primary" : ""}>{it.icon}</span>
                    {it.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ email }: { email: string | null }) {
  return (
    <div className="grid gap-2 border-t border-white/10 pt-4">
      {email ? <p className="truncate px-3 text-xs text-white/55" title={email}>{email}</p> : null}
      <div className="grid grid-cols-2 gap-2">
        <Link href="/dashboard" className="rounded-xl bg-white/10 px-3 py-2 text-center text-sm font-semibold text-white hover:bg-white/15">
          Dashboard
        </Link>
        <form action={signOut}>
          <button type="submit" className="w-full rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold text-white hover:bg-accent hover:text-ink">
            Keluar
          </button>
        </form>
      </div>
      <Link href="/" className="px-3 text-xs font-medium text-white/55 hover:text-white">
        ← Lihat situs
      </Link>
    </div>
  );
}

function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-2.5 text-white">
      <LogoMark size={30} />
      <Wordmark />
      <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">Admin</span>
    </Link>
  );
}

/**
 * Kerangka area admin: sidebar tetap di desktop (lg+), top bar + laci menu di HP/tablet.
 * Hanya dirender setelah requireAdmin() lolos di server (lihat src/app/admin/layout.tsx).
 */
export function AdminShell({ email, children }: { email: string | null; children: ReactNode }) {
  const path = usePathname();
  // Laci terikat ke halaman tempat ia dibuka, jadi otomatis tertutup saat pindah halaman.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const setOpen = (next: boolean) => setOpenOn(next ? path : null);
  const current = ALL.find((it) => isActive(path, it.href));

  // Tombol Escape menutup laci; latar tidak ikut tergulir selama laci terbuka.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <div className="min-h-screen bg-bg lg:pl-64">
      {/* Desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col gap-6 overflow-y-auto bg-primary-900 px-3 py-5 lg:flex">
        <div className="px-3">
          <Brand />
        </div>
        <div className="flex-1">
          <NavList path={path} />
        </div>
        <SidebarFooter email={email} />
      </aside>

      {/* HP & tablet */}
      <header className="sticky top-0 z-40 flex items-center gap-3 bg-primary-900 px-4 py-3 text-white lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka menu admin"
          aria-expanded={open}
          aria-controls="admin-drawer"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 hover:bg-white/15"
        >
          {icon("M4 6h16M4 12h16M4 18h16")}
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/55">Admin</p>
          <p className="truncate font-heading text-lg font-extrabold leading-tight">{current?.label ?? "Admin"}</p>
        </div>
        <Link href="/admin" aria-label="Ringkasan admin" className="shrink-0">
          <LogoMark size={30} />
        </Link>
      </header>

      <div
        className={`fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm transition-opacity lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      <aside
        id="admin-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Menu admin"
        inert={!open}
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(18rem,85vw)] flex-col gap-6 overflow-y-auto bg-primary-900 px-3 py-5 shadow-2xl transition-transform duration-300 lg:hidden ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-3">
          <Brand />
          <button type="button" onClick={() => setOpen(false)} aria-label="Tutup menu" className="grid h-9 w-9 place-items-center rounded-xl text-white hover:bg-white/10">
            {icon("M6 6l12 12M18 6L6 18")}
          </button>
        </div>
        <div className="flex-1">
          <NavList path={path} onNavigate={() => setOpen(false)} />
        </div>
        <SidebarFooter email={email} />
      </aside>

      {/* Item grid diberi min-w-0 agar teks panjang (email, kode order) tidak melebarkan halaman di HP. */}
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10 [&_.grid>*]:min-w-0">{children}</main>
    </div>
  );
}
