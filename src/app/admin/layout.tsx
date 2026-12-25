import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { SiteHeader } from "@/components/SiteHeader";
import { requireAdmin } from "@/lib/auth";

/** Area login: konten bergantung sesi per request, jadi navigasi boleh menunggu server. */
export const instant = false;

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

/**
 * Semua halaman /admin dirender HANYA setelah requireAdmin() lolos di server.
 * Catatan: layout tidak melindungi Server Actions — setiap aksi admin wajib
 * memanggil requireAdmin() sendiri.
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <SiteHeader tone="dark" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Suspense fallback={<div className="h-40 animate-pulse rounded-3xl bg-lavender/50" aria-hidden="true" />}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </main>
    </div>
  );
}

async function AdminGate({ children }: { children: ReactNode }) {
  await requireAdmin();
  // Menu baru dirender setelah role admin terverifikasi.
  return (
    <>
      <AdminNav />
      {children}
    </>
  );
}
