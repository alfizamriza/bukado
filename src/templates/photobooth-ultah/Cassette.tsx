/** Pop-up kaset berisi lagu favorit; gulungan berputar saat musik jalan. */
export function Cassette({ label, title, artist, onNext }: { label: string; title: string; artist: string; onNext: () => void }) {
  return (
    <div className="pb-stage">
      <div className="pb-cassette-wrap">
        <p className="pb-kicker">sebelum mulai, putar ini dulu</p>
        <svg viewBox="0 0 320 200" className="pb-cassette" role="img" aria-label={`Kaset: ${label}`}>
          <rect x="4" y="4" width="312" height="192" rx="16" fill="#1d1717" />
          <rect x="22" y="20" width="276" height="118" rx="8" fill="var(--pb-cream)" />
          <rect x="22" y="20" width="276" height="22" rx="8" fill="var(--pb-red)" />
          <text x="160" y="72" textAnchor="middle" fontFamily="var(--t-heading)" fontSize="26" fill="#1a1414">
            {label}
          </text>
          <rect x="88" y="86" width="144" height="40" rx="20" fill="#2a2222" />
          {[124, 196].map((cx) => (
            <g key={cx} className="pb-reel">
              <circle cx={cx} cy="106" r="15" fill="#f4ead8" />
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <rect key={a} x={cx - 2} y="93" width="4" height="8" fill="#2a2222" transform={`rotate(${a} ${cx} 106)`} />
              ))}
              <circle cx={cx} cy="106" r="4" fill="#2a2222" />
            </g>
          ))}
          <path d="M60 196l20-40h160l20 40" fill="#2b2323" />
          {[96, 140, 180, 224].map((x) => (
            <circle key={x} cx={x} cy="176" r="5" fill="#120e0e" />
          ))}
          <text x="36" y="36" fontSize="12" fontWeight="800" fill="#f4ead8">A</text>
        </svg>
        {title ? (
          <p className="pb-track">
            ♪ {title}
            {artist ? ` — ${artist}` : ""}
          </p>
        ) : null}
        <button type="button" className="pb-btn" onClick={onNext}>
          Lanjut ▸
        </button>
      </div>
    </div>
  );
}
