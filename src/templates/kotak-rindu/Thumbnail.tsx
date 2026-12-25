export default function KotakRinduThumbnail({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 400" className={className} role="img" aria-label="Pratinjau template Kotak Rindu">
      <rect width="300" height="400" fill="#FFF1F3" />
      {[
        [50, 60, 18],
        [245, 90, 14],
        [70, 330, 12],
        [240, 320, 20],
      ].map(([x, y, s], i) => (
        <path key={i} transform={`translate(${x} ${y}) scale(${(s as number) / 24})`} d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" fill={i % 2 ? "#F5A3B7" : "#B8325A"} />
      ))}
      <text x="150" y="78" textAnchor="middle" fill="#8A6170" fontSize="12" fontWeight="700" letterSpacing="4" fontFamily="sans-serif">UNTUK ALYA</text>
      <text x="150" y="122" textAnchor="middle" fill="#B8325A" fontSize="26" fontStyle="italic" fontFamily="Georgia, serif">Ada sesuatu</text>
      <text x="150" y="154" textAnchor="middle" fill="#B8325A" fontSize="26" fontStyle="italic" fontFamily="Georgia, serif">untukmu…</text>
      <g transform="translate(50 170)">
        <path d="M100 70 C80 40 50 46 58 64 C62 72 82 74 100 70Z M100 70 C120 40 150 46 142 64 C138 72 118 74 100 70Z" fill="#F5A3B7" stroke="#3D1724" strokeWidth="5" strokeLinejoin="round" />
        <rect x="28" y="70" width="144" height="34" rx="8" fill="#B8325A" stroke="#3D1724" strokeWidth="5" />
        <rect x="88" y="70" width="24" height="34" fill="#F5A3B7" stroke="#3D1724" strokeWidth="5" />
        <rect x="40" y="104" width="120" height="84" rx="8" fill="#B8325A" stroke="#3D1724" strokeWidth="5" />
        <rect x="88" y="104" width="24" height="84" fill="#F5A3B7" stroke="#3D1724" strokeWidth="5" />
      </g>
    </svg>
  );
}
