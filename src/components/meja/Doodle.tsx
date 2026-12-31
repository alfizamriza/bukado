import type { CSSProperties } from "react";

const SVG_DOODLES = ["hati", "qr"] as const;
type SvgDoodle = (typeof SVG_DOODLES)[number];

export type DoodleName =
  | SvgDoodle
  | "balon"
  | "bulan"
  | "bunga"
  | "cincin"
  | "ikan"
  | "kado"
  | "kamera"
  | "kaset"
  | "kucing"
  | "kue"
  | "surat"
  | "terompet";

type Illustration = "hero-kado" | "hero-kado-isi" | "kosong" | "semak-bunga" | "senyum";

/** Gambar satu warna dari public/brand/meja, dipakai sebagai mask. Warnanya mengikuti `color`. */
const maskStyle = (file: string, style?: CSSProperties) => ({ ...style, "--doodle": `url("/brand/meja/${file}")` }) as CSSProperties;

/** Coretan kecil untuk hiasan dan ikon. */
export function Doodle({ name, className = "", style }: { name: DoodleName; className?: string; style?: CSSProperties }) {
  const ext = (SVG_DOODLES as readonly string[]).includes(name) ? "svg" : "webp";
  return <span aria-hidden="true" className={`doodle ${className}`} style={maskStyle(`${name}.${ext}`, style)} />;
}

/** Ilustrasi besar; atur ukuran dan rasio lewat className. */
export function Illustration({ name, className = "", style }: { name: Illustration; className?: string; style?: CSSProperties }) {
  return <span aria-hidden="true" className={`doodle ${className}`} style={maskStyle(`${name}.webp`, style)} />;
}

/** Ilustrasi utama: kado terbuka berisi surat, foto, dan bunga. */
export function HeroIllustration({ className = "" }: { className?: string }) {
  return (
    <div role="img" aria-label="Kado terbuka berisi surat, foto, dan bunga, dengan anak kecil dan kucing di sampingnya" className={`relative aspect-[1200/883] w-full ${className}`}>
      {/* Isi berwarna kertas, supaya garis kotak-kotak di belakang tidak menembus gambar. */}
      <Illustration name="hero-kado-isi" className="absolute inset-0 text-bg" />
      <Illustration name="hero-kado" className="absolute inset-0" />
    </div>
  );
}
