export default function BenangRestuThumbnail({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 400" className={className} role="img" aria-label="Pratinjau template Benang Restu">
      <defs>
        <pattern id="brt-weave" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="20" height="20" fill="#6E2433" />
          <path d="M0 0H20M0 0V20" stroke="#B8893B" strokeOpacity=".4" strokeWidth="2" />
        </pattern>
      </defs>
      <rect width="150" height="400" fill="url(#brt-weave)" />
      <rect x="150" width="150" height="400" fill="url(#brt-weave)" />
      <rect x="138" width="24" height="400" fill="#B8893B" />
      <path d="M62 70 Q62 24 150 24 Q238 24 238 70 V352 Q238 366 224 366 H76 Q62 366 62 352 Z" fill="#FFFBF4" />
      <path d="M70 72 Q70 32 150 32 Q230 32 230 72 V350 Q230 358 222 358 H78 Q70 358 70 350 Z" fill="none" stroke="#B8893B" strokeWidth="1.5" />
      <g fill="#B8893B" stroke="#7a5a22" strokeWidth="1">
        <path d="M150 64 C136 46 116 44 114 56 C112 68 132 72 150 64z" />
        <path d="M150 64 C164 46 184 44 186 56 C188 68 168 72 150 64z" />
        <ellipse cx="150" cy="64" rx="6" ry="7" />
      </g>
      <text x="150" y="112" textAnchor="middle" fill="#B8893B" fontSize="9" letterSpacing="3" fontFamily="sans-serif" fontWeight="700">UNDANGAN PERNIKAHAN</text>
      <text x="150" y="162" textAnchor="middle" fill="#6E2433" fontSize="38" fontFamily="Georgia, serif">Arsya</text>
      <text x="150" y="190" textAnchor="middle" fill="#B8893B" fontSize="20" fontFamily="Georgia, serif">&amp;</text>
      <text x="150" y="228" textAnchor="middle" fill="#6E2433" fontSize="38" fontFamily="Georgia, serif">Kirana</text>
      <text x="150" y="256" textAnchor="middle" fill="#2E1F1B" fontSize="11" fontFamily="sans-serif">Sabtu, 18 September 2027</text>
      <path d="M96 276 l7-6 7 6-7 6z M124 276 l7-6 7 6-7 6z M152 276 l7-6 7 6-7 6z M180 276 l7-6 7 6-7 6z" fill="none" stroke="#B8893B" strokeWidth="1.3" transform="translate(-9 0)" />
      <rect x="88" y="306" width="124" height="28" rx="14" fill="#6E2433" />
      <text x="150" y="324" textAnchor="middle" fill="#F6EFE3" fontSize="10.5" fontWeight="700" fontFamily="sans-serif">Tarik pita &amp; buka</text>
    </svg>
  );
}
