export default function JanjiTahunBaruThumbnail({ className }: { className?: string }) {
  // Lorong cahaya + kembang api + ucapan 2027.
  const streaks = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    return { x1: 150 + Math.cos(a) * 30, y1: 190 + Math.sin(a) * 30, x2: 150 + Math.cos(a) * (140 + (i % 4) * 30), y2: 190 + Math.sin(a) * (140 + (i % 4) * 30) };
  });
  const burst = (cx: number, cy: number, color: string) =>
    Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      return <line key={`${cx}-${i}`} x1={cx + Math.cos(a) * 6} y1={cy + Math.sin(a) * 6} x2={cx + Math.cos(a) * 24} y2={cy + Math.sin(a) * 24} stroke={color} strokeWidth="2.2" strokeLinecap="round" />;
    });
  return (
    <svg viewBox="0 0 300 400" className={className} role="img" aria-label="Pratinjau template Janji Tahun Baru">
      <rect width="300" height="400" fill="#04070b" />
      {streaks.map((s, i) => (
        <line key={i} {...s} stroke="#7cf0c2" strokeOpacity={0.12 + (i % 3) * 0.08} strokeWidth="1.5" />
      ))}
      {burst(70, 80, "#f2c46d")}
      {burst(232, 64, "#7cf0c2")}
      {burst(240, 150, "#ff7aa8")}
      <text x="150" y="250" textAnchor="middle" fontSize="30" fontFamily="Georgia, serif" fill="#fff">
        Happy New Year
      </text>
      <text x="150" y="300" textAnchor="middle" fontSize="52" fontFamily="Georgia, serif" fontWeight="700" fill="#7cf0c2">
        2027
      </text>
      <rect x="95" y="330" width="110" height="34" rx="17" fill="none" stroke="#c7b8ff" strokeOpacity=".8" />
      <text x="150" y="352" textAnchor="middle" fontSize="12" fontFamily="Arial, sans-serif" fill="#fff">
        Mari menjelajah
      </text>
    </svg>
  );
}
