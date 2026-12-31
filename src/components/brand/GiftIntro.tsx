"use client";

import { useEffect, useState } from "react";
import styles from "./GiftIntro.module.css";
import { INTRO_STORAGE_KEY as STORAGE_KEY } from "./intro-script";

/**
 * Animasi kado terbuka saat link pertama kali dibuka.
 * - Singkat (±1,6 detik) dan otomatis hilang (CSS murni, tidak menunggu JS).
 * - Tombol "Lewati".
 * - Tidak tampil bila `prefers-reduced-motion: reduce` (CSS).
 * - Hanya sekali per sesi tab: `introSeenScript` (di <head> root layout)
 *   menandai <html> sebelum paint sehingga tidak ada kedipan berikutnya.
 */
export function GiftIntro({
  message = "Ada kado untukmu!",
}: {
  message?: string;
}) {
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // sessionStorage bisa diblokir (mode privat); abaikan.
    }
  }, []);

  if (skipped) return null;

  return (
    <div className={styles.intro} role="presentation" data-testid="gift-intro">
      <svg viewBox="0 0 200 200" className={styles.art} aria-hidden="true">
        <g className={styles.burst}>
          <circle
            cx="100"
            cy="90"
            r="7"
            fill="var(--brand-bg)"
            style={{ "--x": "-90px", "--y": "-80px" } as React.CSSProperties}
          />
          <circle
            cx="100"
            cy="90"
            r="5"
            fill="var(--brand-primary)"
            style={{ "--x": "80px", "--y": "-100px" } as React.CSSProperties}
          />
          <rect
            x="96"
            y="86"
            width="9"
            height="9"
            fill="#fff"
            style={{ "--x": "110px", "--y": "-20px" } as React.CSSProperties}
          />
          <rect
            x="96"
            y="86"
            width="8"
            height="8"
            fill="var(--brand-bg)"
            style={{ "--x": "-110px", "--y": "-10px" } as React.CSSProperties}
          />
          <circle
            cx="100"
            cy="90"
            r="6"
            fill="#fff"
            style={{ "--x": "0px", "--y": "-130px" } as React.CSSProperties}
          />
          <circle
            cx="100"
            cy="90"
            r="4"
            fill="var(--brand-primary)"
            style={{ "--x": "-50px", "--y": "-120px" } as React.CSSProperties}
          />
        </g>
        <g className={styles.box}>
          <rect
            x="40"
            y="100"
            width="120"
            height="80"
            rx="8"
            fill="var(--brand-bg)"
            stroke="var(--brand-primary-900)"
            strokeWidth="6"
          />
          <rect
            x="88"
            y="100"
            width="24"
            height="80"
            fill="var(--brand-primary)"
            stroke="var(--brand-primary-900)"
            strokeWidth="6"
          />
        </g>
        <g className={styles.lid}>
          <path
            d="M100 74 C82 46 54 50 60 66 C63 74 82 76 100 74 Z"
            fill="var(--brand-primary)"
            stroke="var(--brand-primary-900)"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path
            d="M100 74 C118 46 146 50 140 66 C137 74 118 76 100 74 Z"
            fill="var(--brand-primary)"
            stroke="var(--brand-primary-900)"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <rect
            x="30"
            y="74"
            width="140"
            height="30"
            rx="8"
            fill="var(--brand-bg)"
            stroke="var(--brand-primary-900)"
            strokeWidth="6"
          />
          <rect
            x="88"
            y="74"
            width="24"
            height="30"
            fill="var(--brand-primary)"
            stroke="var(--brand-primary-900)"
            strokeWidth="6"
          />
        </g>
      </svg>
      <p className={styles.message}>{message}</p>
      <button
        type="button"
        className={`btn btn-ghost ${styles.skip}`}
        onClick={() => setSkipped(true)}
      >
        Lewati
      </button>
    </div>
  );
}
