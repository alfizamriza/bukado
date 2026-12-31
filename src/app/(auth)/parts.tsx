import { Alert } from "@/components/ui/form";

/** Potongan UI bersama halaman auth. */
export function Divider() {
  return (
    <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-muted">
      <span className="h-0.5 flex-1 rounded bg-lavender" />
      atau
      <span className="h-0.5 flex-1 rounded bg-lavender" />
    </div>
  );
}

/** Penjelasan saat pengunjung diarahkan ke sini dari tombol "Lihat demo". */
export function DemoNotice({ next }: { next: string }) {
  if (!next.startsWith("/demo/")) return null;
  return <Alert tone="info">Masuk atau daftar dulu untuk melihat demo. Gratis, dan kamu langsung diantar ke demonya.</Alert>;
}

export function FormSkeleton() {
  return (
    <div className="grid animate-pulse gap-4" aria-hidden="true">
      <div className="h-12 rounded-full bg-lavender/60" />
      <div className="h-4 rounded bg-lavender/40" />
      <div className="h-12 rounded-2xl bg-lavender/40" />
      <div className="h-12 rounded-2xl bg-lavender/40" />
      <div className="h-12 rounded-full bg-lavender/60" />
    </div>
  );
}
