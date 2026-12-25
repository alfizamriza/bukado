export default function JanjiSenjaThumbnail({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 400" className={className} role="img" aria-label="Pratinjau template Janji Senja">
      <defs>
        <linearGradient id="jst-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5A2A3E" />
          <stop offset=".55" stopColor="#E9965B" />
          <stop offset="1" stopColor="#FBD8B0" />
        </linearGradient>
      </defs>
      <rect width="300" height="400" fill="url(#jst-sky)" />
      <circle cx="150" cy="282" r="54" fill="#FFE3B0" />
      <path d="M0 310 C70 280 120 305 160 298 C220 288 260 270 300 292 V400 H0Z" fill="#7A3A2C" />
      <path d="M0 340 C80 320 150 348 220 332 C260 324 280 330 300 326 V400 H0Z" fill="#4D2219" />
      <text x="150" y="88" textAnchor="middle" fill="#fff" fontSize="11" letterSpacing="4" fontFamily="Georgia, serif">UNDANGAN PERNIKAHAN</text>
      <text x="150" y="150" textAnchor="middle" fill="#fff" fontSize="46" fontStyle="italic" fontFamily="Georgia, serif">Raka</text>
      <text x="150" y="182" textAnchor="middle" fill="#fff" fontSize="22" fontFamily="Georgia, serif">&amp;</text>
      <text x="150" y="226" textAnchor="middle" fill="#fff" fontSize="46" fontStyle="italic" fontFamily="Georgia, serif">Nadia</text>
      <rect x="95" y="356" width="110" height="28" rx="14" fill="#fff" />
      <text x="150" y="375" textAnchor="middle" fill="#A8462F" fontSize="12" fontWeight="700" fontFamily="sans-serif">Buka Undangan</text>
    </svg>
  );
}
