/** Balok kerangka dengan kilau berjalan. `dark` untuk halaman berlatar arang. */
export function Skeleton({ className = "", dark = false }: { className?: string; dark?: boolean }) {
  return <div aria-hidden="true" className={`skeleton ${dark ? "skeleton-dark" : ""} ${className}`} />;
}

/** Kerangka halaman akun: judul lalu kartu-kartu, mirip dashboard. */
export function CardsSkeleton({ cards = 4, title = true }: { cards?: number; title?: boolean }) {
  return (
    <div className="grid gap-6" aria-hidden="true">
      {title ? (
        <div className="grid gap-2.5">
          <Skeleton className="h-9 w-56 rounded-xl" />
          <Skeleton className="h-4 w-72 max-w-full rounded" />
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="card grid gap-3 p-5">
            <div className="flex justify-between gap-4">
              <Skeleton className="h-6 w-2/5 rounded-lg" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <Skeleton className="h-4 w-1/3 rounded" />
            <Skeleton className="h-4 w-3/4 rounded" />
            <div className="flex gap-2 pt-1">
              <Skeleton className="h-9 w-16 rounded-lg" />
              <Skeleton className="h-9 w-20 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
