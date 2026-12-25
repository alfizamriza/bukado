export default function TiupLilinThumbnail({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 400" className={className} role="img" aria-label="Pratinjau template Tiup Lilin">
      <rect width="300" height="400" fill="#FFF3F8" />
      {[
        [40, 80, "#D63C83"],
        [250, 60, "#FFB547"],
        [270, 190, "#F3A6C8"],
        [28, 220, "#FFB547"],
      ].map(([x, y, c], i) => (
        <g key={i}>
          <ellipse cx={x as number} cy={y as number} rx="20" ry="25" fill={c as string} />
          <path d={`M${x} ${(y as number) + 25} q 6 20 -4 40`} stroke="#86627A" strokeWidth="1.5" fill="none" />
        </g>
      ))}
      <text x="150" y="70" textAnchor="middle" fill="#FFB547" fontSize="12" fontWeight="800" letterSpacing="3" fontFamily="sans-serif">SELAMAT ULANG TAHUN</text>
      <text x="150" y="122" textAnchor="middle" fill="#D63C83" fontSize="48" fontWeight="800" fontFamily="sans-serif">Kirana</text>
      <ellipse cx="150" cy="352" rx="100" ry="10" fill="#000" opacity=".08" />
      <rect x="60" y="270" width="180" height="76" rx="12" fill="#FFB547" stroke="#3A1830" strokeWidth="3" />
      <rect x="80" y="222" width="140" height="52" rx="10" fill="#D63C83" stroke="#3A1830" strokeWidth="3" />
      <path d="M80 238 q 12 12 24 0 t 24 0 t 24 0 t 24 0 t 24 0 t 20 0" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      {[115, 150, 185].map((x) => (
        <g key={x}>
          <rect x={x - 5} y="184" width="10" height="40" rx="3" fill="#fff" stroke="#3A1830" strokeWidth="2.5" />
          <path d={`M${x} 160 c 8 10 8 18 0 22 c -8 -4 -8 -12 0 -22z`} fill="#FFB547" stroke="#E86A1C" strokeWidth="2" />
        </g>
      ))}
    </svg>
  );
}
