import { SiteHeader } from "@/components/SiteHeader";

/** Area login: konten bergantung sesi per request, jadi navigasi boleh menunggu server. */
export const instant = false;

/** Area user yang wajib login (dashboard, editor, beli, bayar). */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <SiteHeader tone="dark" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
