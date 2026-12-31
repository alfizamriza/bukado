/** Centang yang tergambar saat muncul (animasi .tick di globals.css). */
export function TickIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" className="tick" aria-hidden="true">
      <path d="M4.5 13 10 18.5 20 6" pathLength={1} />
    </svg>
  );
}
