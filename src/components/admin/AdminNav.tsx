"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Ringkasan" },
  { href: "/admin/transaksi", label: "Transaksi" },
  { href: "/admin/link", label: "Link" },
  { href: "/admin/template", label: "Template" },
  { href: "/admin/kategori", label: "Kategori" },
  { href: "/admin/paket", label: "Paket" },
  { href: "/admin/promo", label: "Promo" },
  { href: "/admin/musik", label: "Musik" },
  { href: "/admin/pengguna", label: "Pengguna" },
  { href: "/admin/log", label: "Log" },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Menu admin" className="-mx-4 mb-6 overflow-x-auto px-4">
      <ul className="flex w-max gap-1.5 rounded-full bg-white p-1.5 shadow-[0_2px_0_var(--brand-lavender)]">
        {ITEMS.map((it) => {
          const active = it.href === "/admin" ? path === "/admin" : path.startsWith(it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-full px-3.5 py-1.5 text-sm font-bold ${active ? "bg-primary text-white" : "text-muted hover:bg-lavender/60 hover:text-ink"}`}
              >
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
