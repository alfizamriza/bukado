export default function KolamTenangThumbnail({ className }: { className?: string }) {
  const koi: [number, number, number, string, string][] = [
    [80, 250, -20, "#f07a2a", "#fff6ec"],
    [210, 300, 160, "#fff6ec", "#d8322c"],
    [150, 350, 30, "#f2b632", "#fff3d6"],
  ];
  return (
    <svg viewBox="0 0 300 400" className={className} role="img" aria-label="Pratinjau template Kolam Tenang">
      <defs>
        <linearGradient id="kt-th-w" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6cb7b8" />
          <stop offset="1" stopColor="#4a9799" />
        </linearGradient>
      </defs>
      <rect width="300" height="400" fill="url(#kt-th-w)" />
      {[
        [40, 40, 50],
        [250, 90, 40],
        [120, 170, 70],
        [230, 220, 55],
        [30, 330, 60],
      ].map(([x, y, w], i) => (
        <path key={i} d={`M${x} ${y}q${w! / 4} -8 ${w! / 2} 0t${w! / 2} 0`} stroke="#d9f2ee" strokeWidth="3" fill="none" opacity=".7" />
      ))}
      {koi.map(([x, y, r, b, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M-30 0q-8-10-16-8q4 8 0 16q8 2 16-8z" fill={b} opacity=".8" />
          <ellipse cx="0" cy="0" rx="30" ry="10" fill={b} />
          <ellipse cx="4" cy="-2" rx="9" ry="5" fill={s} />
          <ellipse cx="-14" cy="2" rx="6" ry="4" fill={s} />
          <circle cx="22" cy="-4" r="1.6" fill="#1b1414" />
          <circle cx="22" cy="4" r="1.6" fill="#1b1414" />
        </g>
      ))}
      <g transform="translate(235 345)">
        <path d="M0 0L34 -9A35 35 0 1 1 34 9Z" fill="#66a55c" />
        <circle r="10" fill="#f39bb5" />
        <circle r="4" fill="#f4c542" />
      </g>
      <rect x="40" y="70" width="220" height="120" rx="26" fill="#fffaf2" opacity=".95" />
      <text x="150" y="108" textAnchor="middle" fill="#c4203a" fontSize="22" fontFamily="cursive">untuk Kamu</text>
      <text x="150" y="150" textAnchor="middle" fill="#3b2026" fontSize="32" fontWeight="700" fontFamily="system-ui, sans-serif">Kolam Tenang</text>
      <text x="150" y="174" textAnchor="middle" fill="#86656a" fontSize="12" fontFamily="system-ui, sans-serif">ketuk airnya, beri makan ikan</text>
    </svg>
  );
}
