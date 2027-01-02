/** Sampul katalog: gang kota dan Si Jaring yang membawa bunga. */
export default function MisiSiJaringThumbnail({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 400" className={className} role="img" aria-label="Pratinjau template Misi Si Jaring" preserveAspectRatio="xMidYMid slice">
      <rect width="300" height="400" fill="#17140f" />
      <image href="/misi-si-jaring/kota.webp" width="300" height="534" y="-40" preserveAspectRatio="xMidYMid slice" />
      <image href="/misi-si-jaring/ayun-bunga.webp" x="62" y="-14" width="186" height="323" />
      <g transform="rotate(-3 150 350)">
        <rect x="32" y="318" width="244" height="60" fill="#100d0e" />
        <rect x="26" y="312" width="244" height="60" fill="#fff9ec" stroke="#100d0e" strokeWidth="4" />
        <text x="148" y="352" textAnchor="middle" fontSize="29" fontWeight="800" fill="#c2182b" fontFamily="var(--font-fredoka), system-ui, sans-serif">
          Misi Si Jaring
        </text>
      </g>
    </svg>
  );
}
