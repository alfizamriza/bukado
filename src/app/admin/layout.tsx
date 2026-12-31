import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { CardsSkeleton } from "@/components/ui/Skeleton";
import { AdminShell } from "@/components/admin/AdminNav";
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
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg lg:pl-64" aria-hidden="true">
          <div className="fixed inset-y-0 left-0 hidden w-64 bg-primary-900 lg:block" />
          <div className="h-16 bg-primary-900 lg:hidden" />
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10">
            <CardsSkeleton />
          </div>
        </div>
      }
    >
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}

async function AdminGate({ children }: { children: ReactNode }) {
  const user = await requireAdmin();
  // Menu baru dirender setelah role admin terverifikasi.
  return <AdminShell email={user.email}>{children}</AdminShell>;
}
