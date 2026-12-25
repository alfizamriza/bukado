export default function BukuKenanganThumbnail({ className }: { className?: string }) {
  const stars: [number, number][] = [
    [40, 60],
    [90, 44],
    [140, 70],
    [190, 50],
    [250, 76],
  ];
  return (
    <svg viewBox="0 0 300 400" className={className} role="img" aria-label="Pratinjau template Buku Kenangan">
      <defs>
        <radialGradient id="bk-th-sky" cx="50%" cy="30%" r="80%">
          <stop offset="0" stopColor="#3b2c7a" />
          <stop offset="1" stopColor="#0d0820" />
        </radialGradient>
      </defs>
      <rect width="300" height="400" fill="url(#bk-th-sky)" />
      {Array.from({ length: 40 }, (_, i) => (
        <circle key={i} cx={(i * 73) % 300} cy={(i * 131) % 400} r={(i % 3) * 0.5 + 0.5} fill="#fff" opacity=".7" />
      ))}
      <polyline points={stars.map((s) => s.join(",")).join(" ")} fill="none" stroke="#f6c56b" strokeWidth="2" />
      {stars.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="5" fill="#fff3c4" />
      ))}
      <g transform="translate(150 255) rotate(-8)">
        <rect x="-95" y="-110" width="190" height="230" rx="8" fill="#14102a" opacity=".45" transform="translate(8 10)" />
        <rect x="-95" y="-110" width="190" height="230" rx="8" fill="#3a2f86" />
        <rect x="-95" y="-110" width="14" height="230" rx="4" fill="#2a2166" />
        <rect x="-62" y="-50" width="140" height="80" fill="#f4efe6" />
        <text x="8" y="0" textAnchor="middle" fontSize="34" fontFamily="cursive" fontWeight="700" fill="#3a2f86">
          untukmu
        </text>
        <path d="M50 70c-14-10-9-20 0-14c9-6 14 4 0 14z" fill="#ff7aa8" />
      </g>
    </svg>
  );
}
