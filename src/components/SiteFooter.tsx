import Link from "next/link";
import { brand } from "@brand";
import { Logo } from "@/components/brand/Logo";

export function SiteFooter() {
  return (
    <footer className="bg-ink px-4 py-8 text-sm text-[#A9A1C6] sm:px-10">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
        <Logo tone="light" size={28} />
        <span>
          {brand.tagline} · © {brand.name}
        </span>
        <nav className="flex gap-5">
          <Link href="/katalog" className="hover:text-white">
            Katalog
          </Link>
          <Link href="/bantuan" className="hover:text-white">
            Bantuan
          </Link>
          <Link href="/syarat" className="hover:text-white">
            Syarat
          </Link>
          <Link href="/privasi" className="hover:text-white">
            Privasi
          </Link>
        </nav>
      </div>
    </footer>
  );
}
