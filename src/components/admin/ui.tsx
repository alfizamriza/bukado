import Link from "next/link";
import type { ReactNode } from "react";

export function AdminHeader({ title, desc, children }: { title: string; desc?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-sm font-bold uppercase tracking-widest text-accent-600">Admin</p>
        <h1 className="text-3xl font-extrabold text-ink">{title}</h1>
        {desc ? <p className="mt-1 text-sm text-muted">{desc}</p> : null}
      </div>
      {children}
    </header>
  );
}

export function Pill({ children, className = "bg-lavender text-muted" }: { children: ReactNode; className?: string }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${className}`}>{children}</span>;
}

export const ORDER_STATUS: Record<string, { label: string; className: string }> = {
  pending: { label: "Menunggu", className: "bg-sun/30 text-ink" },
  paid: { label: "Lunas", className: "bg-emerald-100 text-emerald-900" },
  failed: { label: "Gagal", className: "bg-accent/20 text-ink" },
  expired: { label: "Kedaluwarsa", className: "bg-lavender text-muted" },
  cancelled: { label: "Dibatalkan", className: "bg-lavender text-muted" },
  refunded: { label: "Refund", className: "bg-accent/20 text-ink" },
};

/** Navigasi halaman dengan mempertahankan filter lain di query string. */
export function Pager({ basePath, params, page, hasNext }: { basePath: string; params: Record<string, string | undefined>; page: number; hasNext: boolean }) {
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries({ ...params, page: p > 1 ? String(p) : undefined }).filter((e): e is [string, string] => Boolean(e[1])));
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  if (page <= 1 && !hasNext) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      {page > 1 ? (
        <Link href={href(page - 1)} className="btn btn-outline px-3 py-1.5 text-sm">
          ← Sebelumnya
        </Link>
      ) : (
        <span />
      )}
      <span className="text-muted">Halaman {page}</span>
      {hasNext ? (
        <Link href={href(page + 1)} className="btn btn-outline px-3 py-1.5 text-sm">
          Berikutnya →
        </Link>
      ) : (
        <span />
      )}
    </div>
  );
}

/** Tabel sederhana yang bisa digulir horizontal di layar kecil. */
export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b-2 border-lavender text-xs uppercase tracking-wider text-muted">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-3 font-bold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-lavender/70">
          {empty ? (
            <tr>
              <td colSpan={head.length} className="px-4 py-8 text-center text-muted">
                Tidak ada data.
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}

export const PAGE_SIZE = 50;

/** Ambil string tunggal dari searchParams. */
export const sp = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
export const pageOf = (v: string | string[] | undefined) => Math.max(1, Math.min(1000, Number(sp(v)) || 1));
