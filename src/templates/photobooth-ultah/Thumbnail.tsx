export default function PhotoboothUltahThumbnail({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 400" className={className} role="img" aria-label="Pratinjau template Photobooth Ulang Tahun">
      <rect width="300" height="400" fill="#7a1712" />
      {Array.from({ length: 60 }, (_, i) => (
        <circle key={i} cx={(i * 47) % 300} cy={(i * 89) % 400} r="1" fill="#000" opacity=".25" />
      ))}
      <path d="M40 70c0-8 12-8 12 0s-18 13-23 0s13-28 33-18" fill="none" stroke="#f2b233" strokeWidth="5" strokeLinecap="round" />
      <text x="150" y="64" textAnchor="middle" fontSize="38" fontFamily="cursive" fontWeight="700" fill="#f4ead8">
        happy <tspan fill="#f2b233">birthday</tspan>
      </text>
      <g transform="translate(150 230) rotate(-5)">
        <rect x="-62" y="-140" width="124" height="290" fill="#f4ead8" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <rect x="-52" y={-130 + i * 64} width="104" height="56" fill="#1a1414" />
            <rect x="-48" y={-126 + i * 64} width="96" height="48" fill={i % 2 ? "#9a8f86" : "#b8aea4"} />
            <circle cx={-14 + (i % 2) * 14} cy={-108 + i * 64} r="8" fill="#2a2420" />
            <circle cx={12 - (i % 2) * 10} cy={-106 + i * 64} r="8" fill="#2a2420" />
          </g>
        ))}
        <text x="0" y="140" textAnchor="middle" fontSize="16" fontFamily="cursive" fill="#7a1712">
          26.12
        </text>
      </g>
      <path d="M232 300l8 22h24l-19 14 7 23-20-14-20 14 7-23-19-14h24z" fill="none" stroke="#f2b233" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}
