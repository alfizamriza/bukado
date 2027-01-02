/** Tangkapan pembuka kebun (lihat public/kebun-bunga/taman-hati.webp). */
export default function KebunBungaThumbnail({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 400" className={className} role="img" aria-label="Pratinjau template Kebun Bunga" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="kb-thumb" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6ee" stopOpacity="0" />
          <stop offset=".45" stopColor="#fff6ee" stopOpacity=".94" />
          <stop offset="1" stopColor="#fff6ee" />
        </linearGradient>
      </defs>
      <rect width="300" height="400" fill="#b5d78c" />
      <image href="/kebun-bunga/taman-hati.webp" width="300" height="400" preserveAspectRatio="xMidYMid slice" />
      <rect y="285" width="300" height="115" fill="url(#kb-thumb)" />
      <text x="150" y="366" textAnchor="middle" fontSize="30" fontStyle="italic" fontFamily="Georgia, serif" fill="#43222f">
        untuk kamu
      </text>
    </svg>
  );
}
