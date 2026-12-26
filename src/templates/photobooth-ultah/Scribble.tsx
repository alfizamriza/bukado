/** Coretan krayon kuning (spiral/bintang) dekoratif, digambar sendiri. */
export function Scribble({ kind = "spiral", className = "", style }: { kind?: "spiral" | "star" | "heart"; className?: string; style?: React.CSSProperties }) {
  const d =
    kind === "spiral"
      ? "M50 50c0-6 9-6 9 0s-14 10-18 0s10-22 26-14s14 32-6 38s-40-10-34-32s38-34 58-16"
      : kind === "star"
        ? "M50 8l10 28h30l-24 18 9 30-25-18-25 18 9-30-24-18h30z"
        : "M50 86C14 60 10 34 28 24s22 8 22 8s4-18 22-8s14 36-22 62z";
  return (
    <svg viewBox="0 0 100 100" className={`pb-scribble ${className}`} style={style} aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
