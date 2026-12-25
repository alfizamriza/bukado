import type { ReactNode } from "react";

/*
 * Ilustrasi beranda (SVG murni, dirender di server).
 * Simbol bersama (#hk-logo, #hk-heart, #hk-star, #hk-spark) didefinisikan
 * sekali oleh <HomeSymbols/> lalu dipakai ulang lewat <use href>.
 */

export function HomeSymbols() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        <symbol id="hk-logo" viewBox="0 0 64 64">
          <path d="M32 18 C24 6 12 8 14 16 C15 20 24 20 32 18 Z" fill="#FF5FA2" stroke="#1E1833" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M32 18 C40 6 52 8 50 16 C49 20 40 20 32 18 Z" fill="#FF5FA2" stroke="#1E1833" strokeWidth="3.5" strokeLinejoin="round" />
          <rect x="8" y="18" width="48" height="12" rx="3" fill="#FFB547" stroke="#1E1833" strokeWidth="3.5" />
          <rect x="12" y="30" width="40" height="26" rx="3" fill="#FFB547" stroke="#1E1833" strokeWidth="3.5" />
          <rect x="27" y="18" width="10" height="38" fill="#FF5FA2" stroke="#1E1833" strokeWidth="3.5" />
        </symbol>
        <symbol id="hk-heart" viewBox="0 0 24 24">
          <path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" />
        </symbol>
        <symbol id="hk-star" viewBox="0 0 24 24">
          <path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z" />
        </symbol>
        <symbol id="hk-spark" viewBox="0 0 24 24">
          <path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z" />
        </symbol>
      </defs>
    </svg>
  );
}

type UseProps = { x?: number; y?: number; size: number; fill?: string };
export const Heart = ({ x, y, size, fill }: UseProps) => <use href="#hk-heart" x={x} y={y} width={size} height={size} fill={fill} />;
export const Star = ({ x, y, size, fill }: UseProps) => <use href="#hk-star" x={x} y={y} width={size} height={size} fill={fill} />;
export const Spark = ({ x, y, size, fill }: UseProps) => <use href="#hk-spark" x={x} y={y} width={size} height={size} fill={fill} />;
export const LogoUse = ({ x, y, size }: UseProps) => <use href="#hk-logo" x={x} y={y} width={size} height={size} />;

/**
 * Pola "QR" dekoratif — BUKAN kode QR asli, hanya hiasan.
 * Deterministik (seed) supaya hasil server & klien sama.
 */
export function FakeQr({ size, cell, color, seed }: { size: number; cell: number; color: string; seed: number }) {
  const n = Math.floor(size / cell);
  const inFinder = (i: number, j: number) => (i < 8 && j < 8) || (i >= n - 8 && j < 8) || (i < 8 && j >= n - 8);
  const cells: ReactNode[] = [];
  let state = seed;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (inFinder(i, j)) continue;
      state = (state * 9301 + 49297) % 233280;
      if (state / 233280 > 0.5) cells.push(<rect key={`${i}-${j}`} x={i * cell} y={j * cell} width={cell} height={cell} fill={color} />);
    }
  }
  const finder = (x: number, y: number) => (
    <g key={`f${x}-${y}`}>
      <rect x={x * cell} y={y * cell} width={7 * cell} height={7 * cell} rx={cell} fill={color} />
      <rect x={(x + 1) * cell} y={(y + 1) * cell} width={5 * cell} height={5 * cell} rx={cell * 0.6} fill="#fff" />
      <rect x={(x + 2) * cell} y={(y + 2) * cell} width={3 * cell} height={3 * cell} rx={cell * 0.4} fill={color} />
    </g>
  );
  return (
    <>
      {cells}
      {finder(0, 0)}
      {finder(n - 7, 0)}
      {finder(0, n - 7)}
    </>
  );
}

/* ---------------- Hero ---------------- */

export function EnvelopeArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 140 100" aria-hidden="true">
      <rect x="6" y="10" width="128" height="84" rx="10" fill="#FBF7FF" stroke="#1E1833" strokeWidth="4" />
      <path d="M8 16 L70 60 L132 16" fill="none" stroke="#1E1833" strokeWidth="4" strokeLinejoin="round" />
      <Heart x={58} y={50} size={24} fill="#FF5FA2" />
    </svg>
  );
}

/** Kado besar; tutup (data-lid) & hati (data-hearts) digerakkan HomeEffects saat scroll. */
export function GiftArt({ className, lidClass }: { className?: string; lidClass: string }) {
  return (
    <svg className={className} viewBox="0 0 380 360" aria-hidden="true">
      <g transform="rotate(-14 190 200)">
        <ellipse cx="190" cy="330" rx="150" ry="18" fill="#1E1833" opacity=".18" />
        <rect x="60" y="160" width="260" height="170" rx="14" fill="#FBF7FF" stroke="#1E1833" strokeWidth="7" />
        <rect x="60" y="160" width="260" height="34" fill="#E2D7FF" />
        <rect x="60" y="160" width="260" height="170" rx="14" fill="none" stroke="#1E1833" strokeWidth="7" />
        <rect x="166" y="160" width="48" height="170" fill="#FF5FA2" stroke="#1E1833" strokeWidth="7" />
        <Star x={90} y={220} size={26} fill="#FFB547" />
        <Star x={256} y={262} size={22} fill="#FFB547" />
        <Heart x={252} y={206} size={24} fill="#6D3FD6" />
        <Heart x={96} y={276} size={20} fill="#6D3FD6" />
        <g className={lidClass} data-lid="">
          <path d="M190 112 C150 50 92 60 104 96 C110 112 152 116 190 112 Z" fill="#FF5FA2" stroke="#1E1833" strokeWidth="7" strokeLinejoin="round" />
          <path d="M190 112 C230 50 288 60 276 96 C270 112 228 116 190 112 Z" fill="#FF5FA2" stroke="#1E1833" strokeWidth="7" strokeLinejoin="round" />
          <rect x="44" y="110" width="292" height="54" rx="12" fill="#FBF7FF" stroke="#1E1833" strokeWidth="7" />
          <rect x="166" y="110" width="48" height="54" fill="#FF5FA2" stroke="#1E1833" strokeWidth="7" />
        </g>
        <g data-hearts="" opacity="0">
          <Heart x={120} y={60} size={34} fill="#FF5FA2" />
          <Heart x={220} y={30} size={44} fill="#FFB547" />
          <Spark x={176} y={70} size={26} fill="#fff" />
        </g>
      </g>
    </svg>
  );
}

export function RibbonArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 260 300" aria-hidden="true">
      <path
        data-ribbon=""
        d="M10 20 C120 0 230 40 200 110 C170 180 60 140 90 210 C110 260 200 250 220 290"
        fill="none"
        stroke="#FBF7FF"
        strokeWidth="9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PhoneArt({ className, scanClass }: { className?: string; scanClass: string }) {
  return (
    <svg className={className} viewBox="0 0 220 380" aria-hidden="true">
      <g transform="rotate(12 110 190)">
        <rect x="20" y="10" width="180" height="350" rx="34" fill="#1E1833" />
        <rect x="32" y="40" width="156" height="300" rx="20" fill="#FBF7FF" />
        <rect x="88" y="20" width="44" height="8" rx="4" fill="#3A3157" />
        <g transform="translate(55 90)">
          <rect width="110" height="110" rx="10" fill="#fff" stroke="#6D3FD6" strokeWidth="4" />
          <g transform="translate(8 8)">
            <FakeQr size={94} cell={4} color="#1E1833" seed={7} />
          </g>
          <rect className={scanClass} x="-6" y="6" width="122" height="4" rx="2" fill="#FF5FA2" />
        </g>
        <text x="110" y="240" textAnchor="middle" fontFamily="var(--font-heading), sans-serif" fontWeight="800" fontSize="20" fill="#1E1833">
          Scan aku!
        </text>
        <rect x="60" y="262" width="100" height="32" rx="16" fill="#6D3FD6" />
        <text x="110" y="283" textAnchor="middle" fontFamily="var(--font-body), sans-serif" fontWeight="700" fontSize="13" fill="#fff">
          Buka kado
        </text>
      </g>
    </svg>
  );
}

/* ---------------- Kartu langkah ---------------- */

export function StepArt({ step, className }: { step: 1 | 2 | 3 | 4; className?: string }) {
  const s = { stroke: "#1E1833", strokeWidth: 4 };
  return (
    <svg className={className} viewBox="0 0 190 190" aria-hidden="true">
      {step === 1 ? (
        <>
          <rect x="14" y="14" width="74" height="96" rx="12" fill="#E2D7FF" {...s} />
          <rect x="102" y="14" width="74" height="70" rx="12" fill="#FFD6E8" {...s} />
          <rect x="14" y="122" width="74" height="54" rx="12" fill="#FFE7BF" {...s} />
          <rect x="102" y="96" width="74" height="80" rx="12" fill="#6D3FD6" {...s} />
          <Heart x={38} y={44} size={26} fill="#FF5FA2" />
          <Star x={126} y={34} size={26} fill="#FFB547" />
          <LogoUse x={118} y={114} size={42} />
          <circle cx="150" cy="150" r="24" fill="#FFB547" {...s} />
          <path d="M140 150l7 7 13-14" fill="none" stroke="#1E1833" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : step === 2 ? (
        <>
          <rect x="46" y="8" width="98" height="174" rx="18" fill="#1E1833" />
          <rect x="54" y="24" width="82" height="142" rx="10" fill="#FBF7FF" />
          <rect x="62" y="34" width="66" height="44" rx="8" fill="#FFD6E8" />
          <Heart x={83} y={44} size={24} fill="#FF5FA2" />
          <rect x="62" y="86" width="50" height="8" rx="4" fill="#6D3FD6" />
          <rect x="62" y="100" width="66" height="6" rx="3" fill="#E2D7FF" />
          <rect x="62" y="112" width="58" height="6" rx="3" fill="#E2D7FF" />
          <circle cx="70" cy="140" r="8" fill="#6D3FD6" />
          <circle cx="92" cy="140" r="8" fill="#FF5FA2" />
          <circle cx="114" cy="140" r="8" fill="#FFB547" />
          <g transform="rotate(35 150 120)">
            <rect x="140" y="70" width="18" height="90" rx="4" fill="#FFB547" {...s} />
            <path d="M140 160 l9 18 9-18z" fill="#FBF7FF" {...s} strokeLinejoin="round" />
          </g>
        </>
      ) : step === 3 ? (
        <>
          <path d="M95 14 C 130 14 164 40 164 86 C164 132 95 176 95 176 C95 176 26 132 26 86 C26 40 60 14 95 14z" fill="#FF5FA2" {...s} />
          <rect x="55" y="48" width="80" height="80" rx="8" fill="#fff" stroke="#1E1833" strokeWidth="3" />
          <g transform="translate(61 54)">
            <FakeQr size={68} cell={3} color="#6D3FD6" seed={11} />
          </g>
        </>
      ) : (
        <>
          <circle cx="95" cy="95" r="76" fill="#FFB547" {...s} />
          <circle cx="95" cy="95" r="58" fill="none" stroke="#FBF7FF" strokeWidth="4" strokeDasharray="6 8" />
          <path
            d="M60 95c0-14 10-22 20-22 18 0 22 44 40 44 10 0 20-8 20-22s-10-22-20-22c-18 0-22 44-40 44-10 0-20-8-20-22z"
            fill="none"
            stroke="#1E1833"
            strokeWidth="9"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

/* ---------------- Lingkaran kategori ---------------- */

export function CategoryIcon({ kind }: { kind: string }) {
  if (kind === "undangan")
    return (
      <svg width="58" height="58" viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="24" cy="36" r="14" fill="none" stroke="#FFB547" strokeWidth="6" />
        <circle cx="38" cy="36" r="14" fill="none" stroke="#6D3FD6" strokeWidth="6" />
        <path d="M38 10l5 6-5 6-5-6z" fill="#FF5FA2" />
      </svg>
    );
  if (kind === "ucapan")
    return (
      <svg width="58" height="58" viewBox="0 0 60 60" aria-hidden="true">
        <rect x="12" y="30" width="36" height="22" rx="4" fill="#FF5FA2" />
        <rect x="27" y="14" width="6" height="16" rx="2" fill="#6D3FD6" />
        <path d="M30 4c4 5 4 8 0 10-4-2-4-5 0-10z" fill="#FFB547" />
      </svg>
    );
  return (
    <svg width="58" height="58" viewBox="0 0 64 64" aria-hidden="true">
      <LogoUse size={64} />
    </svg>
  );
}

export function CategoryArt({ kind, className }: { kind: string; className?: string }) {
  const s = { stroke: "#1E1833", strokeWidth: 4 };
  return (
    <svg className={className} viewBox="0 0 220 120" aria-hidden="true">
      {kind === "undangan" ? (
        <>
          <ellipse cx="110" cy="108" rx="96" ry="10" fill="#1E1833" opacity=".25" />
          <rect x="40" y="58" width="140" height="48" rx="8" fill="#FBF7FF" {...s} />
          <rect x="62" y="22" width="96" height="38" rx="8" fill="#FFD6E8" {...s} />
          <path d="M40 76 q 17 12 35 0 t 35 0 t 35 0 t 35 0" fill="none" stroke="#FF5FA2" strokeWidth="4" />
          <Heart x={98} y={2} size={24} fill="#FF5FA2" />
        </>
      ) : kind === "ucapan" ? (
        <>
          <ellipse cx="110" cy="110" rx="90" ry="10" fill="#1E1833" opacity=".25" />
          <path d="M30 104h160l-12-14H42z" fill="#FBF7FF" {...s} strokeLinejoin="round" />
          <rect x="54" y="48" width="112" height="44" rx="8" fill="#FFB547" {...s} />
          <path d="M54 62 q 14 10 28 0 t 28 0 t 28 0 t 28 0" fill="none" stroke="#FBF7FF" strokeWidth="6" />
          <g fill="#6D3FD6" stroke="#1E1833" strokeWidth="3">
            <rect x="78" y="22" width="8" height="26" rx="2" />
            <rect x="106" y="16" width="8" height="32" rx="2" />
            <rect x="134" y="22" width="8" height="26" rx="2" />
          </g>
          <g fill="#FF5FA2">
            <path d="M82 8c4 5 4 9 0 12-4-3-4-7 0-12z" />
            <path d="M110 2c4 5 4 9 0 12-4-3-4-7 0-12z" />
            <path d="M138 8c4 5 4 9 0 12-4-3-4-7 0-12z" />
          </g>
        </>
      ) : (
        <>
          <ellipse cx="110" cy="110" rx="96" ry="10" fill="#1E1833" opacity=".25" />
          <g transform="rotate(-8 70 80)">
            <rect x="24" y="50" width="96" height="62" rx="8" fill="#FBF7FF" {...s} />
            <path d="M26 54l46 32 46-32" fill="none" {...s} />
            <Heart x={62} y={70} size={20} fill="#FF5FA2" />
          </g>
          <rect x="118" y="56" width="72" height="54" rx="6" fill="#6D3FD6" {...s} />
          <rect x="110" y="40" width="88" height="20" rx="5" fill="#6D3FD6" {...s} />
          <rect x="146" y="40" width="16" height="70" fill="#FFB547" {...s} />
          <path
            d="M154 40 c-12-22-34-16-28-4 4 6 16 6 28 4z M154 40 c12-22 34-16 28-4 -4 6-16 6-28 4z"
            fill="#FFB547"
            {...s}
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

/* ---------------- Bingkai QR ---------------- */

export const QR_FRAMES = [
  {
    name: "Kotak",
    color: "#6D3FD6",
    box: [52, 52, 96],
    frame: (
      <>
        <rect x="6" y="6" width="188" height="188" rx="30" fill="#FBF7FF" stroke="#1E1833" strokeWidth="6" />
        <rect x="16" y="16" width="168" height="168" rx="22" fill="none" stroke="#6D3FD6" strokeWidth="4" strokeDasharray="10 8" />
      </>
    ),
  },
  {
    name: "Love",
    color: "#E8448A",
    box: [56, 54, 88],
    frame: (
      <path
        d="M100 194 C 40 160 0 120 0 70 C0 30 30 4 62 4 C 80 4 92 14 100 26 C108 14 120 4 138 4 C170 4 200 30 200 70 C200 120 160 160 100 194z"
        fill="#FFD6E8"
        stroke="#1E1833"
        strokeWidth="6"
      />
    ),
  },
  {
    name: "Bintang",
    color: "#1E1833",
    box: [64, 70, 72],
    frame: (
      <path d="M100 2 L126 62 L196 66 L144 112 L160 190 L100 152 L40 190 L56 112 L4 66 L74 62z" fill="#FFB547" stroke="#1E1833" strokeWidth="6" strokeLinejoin="round" />
    ),
  },
  {
    name: "Lingkaran",
    color: "#3B2397",
    box: [54, 54, 92],
    frame: (
      <>
        <circle cx="100" cy="100" r="96" fill="#E2D7FF" stroke="#1E1833" strokeWidth="6" />
        <circle cx="100" cy="100" r="84" fill="none" stroke="#fff" strokeWidth="4" strokeDasharray="4 9" strokeLinecap="round" />
      </>
    ),
  },
  {
    name: "Kado",
    color: "#6D3FD6",
    box: [56, 82, 88],
    frame: (
      <>
        <path
          d="M100 40 C80 6 50 12 56 30 C59 38 80 40 100 40Z M100 40 C120 6 150 12 144 30 C141 38 120 40 100 40Z"
          fill="#FF5FA2"
          stroke="#1E1833"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <rect x="8" y="40" width="184" height="154" rx="16" fill="#FFB547" stroke="#1E1833" strokeWidth="6" />
        <rect x="90" y="40" width="20" height="154" fill="#FF5FA2" stroke="#1E1833" strokeWidth="5" />
      </>
    ),
  },
] as const;

export function QrFrameArt({ index, className }: { index: number; className?: string }) {
  const f = QR_FRAMES[index]!;
  const [x, y, size] = f.box;
  return (
    <svg className={className} viewBox="0 0 200 200" role="img" aria-label={`Contoh bingkai QR ${f.name}`}>
      {f.frame}
      <rect x={x - 6} y={y - 6} width={size + 12} height={size + 12} rx="8" fill="#fff" />
      <g transform={`translate(${x} ${y})`}>
        <FakeQr size={size} cell={size / 24} color={f.color} seed={20 + index} />
      </g>
      <g transform={`translate(${x + size / 2 - 11} ${y + size / 2 - 11})`}>
        <rect width="22" height="22" rx="5" fill="#fff" />
        <LogoUse x={2} y={2} size={18} />
      </g>
    </svg>
  );
}

/** Pola doodle untuk latar bagian gelap. */
export function DoodlePattern({ className }: { className?: string }) {
  return (
    <svg className={className} width="100%" height="100%" aria-hidden="true">
      <defs>
        <pattern id="hk-doodle" width="120" height="120" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
          <Heart x={10} y={12} size={22} fill="#fff" />
          <Star x={70} y={20} size={18} fill="#fff" />
          <Spark x={40} y={70} size={16} fill="#fff" />
          <rect x="84" y="74" width="22" height="18" rx="3" fill="none" stroke="#fff" strokeWidth="3" />
          <path d="M84 80h22M95 74v18" stroke="#fff" strokeWidth="3" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#hk-doodle)" />
    </svg>
  );
}

/** Pembatas bergelombang antarbagian. */
export function Wave({ from, to, shape = "zigzag" }: { from: string; to: string; shape?: "zigzag" | "smooth" | "smooth-alt" }) {
  const d =
    shape === "zigzag"
      ? `M0 40 V20 Q 15 0 30 20 ${Array.from({ length: 39 }, (_, i) => `T ${60 + i * 30} 20`).join(" ")} V40z`
      : shape === "smooth"
        ? "M0 40 V20 C 200 -6 400 46 600 20 S 1000 -6 1200 20 V40z"
        : "M0 40 V20 C 200 46 400 -6 600 20 S 1000 46 1200 20 V40z";
  return (
    <svg viewBox="0 0 1200 40" preserveAspectRatio="none" aria-hidden="true" style={{ display: "block", width: "100%", height: 40, background: from }}>
      <path d={d} fill={to} />
    </svg>
  );
}
