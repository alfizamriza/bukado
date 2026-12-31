import Link from "next/link";
import { brand } from "@brand";

type LogoMarkProps = { size?: number; className?: string; title?: string };

/** Ikon kotak kado + pita. Bentuk tebal agar tetap terbaca di ukuran kecil. */
export function LogoMark({ size = 36, className, title }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path
        d="M32 18 C24 6 12 8 14 16 C15 20 24 20 32 18 Z"
        fill="var(--brand-primary)"
        stroke="var(--brand-primary-900)"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M32 18 C40 6 52 8 50 16 C49 20 40 20 32 18 Z"
        fill="var(--brand-primary)"
        stroke="var(--brand-primary-900)"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <rect x="8" y="18" width="48" height="12" rx="3" fill="var(--brand-bg)" stroke="var(--brand-primary-900)" strokeWidth="3.5" />
      <rect x="12" y="30" width="40" height="26" rx="3" fill="var(--brand-bg)" stroke="var(--brand-primary-900)" strokeWidth="3.5" />
      <rect x="27" y="18" width="10" height="38" fill="var(--brand-primary)" stroke="var(--brand-primary-900)" strokeWidth="3.5" />
    </svg>
  );
}

/** Nama brand dalam font tulisan tangan Playwrite NZ Guides (lihat src/lib/fonts.ts). */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`text-[1.3rem] leading-none ${className}`} style={{ fontFamily: "var(--font-wordmark), cursive", paddingBlock: "0.2em" }}>
      {brand.name}
    </span>
  );
}

type LogoProps = { href?: string; tone?: "light" | "dark"; size?: number };

/** Logo lengkap: ikon + wordmark. */
export function Logo({ href = "/", tone = "dark", size = 34 }: LogoProps) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2.5 ${tone === "light" ? "text-bg" : "text-ink"}`}
    >
      <LogoMark size={size} />
      <Wordmark />
    </Link>
  );
}
