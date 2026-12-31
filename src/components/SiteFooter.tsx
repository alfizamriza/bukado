import Link from "next/link";
import { brand } from "@brand";
import { Logo } from "@/components/brand/Logo";

export function SiteFooter() {
  return (
    <footer className="bg-primary-900 px-4 py-8 text-sm text-[#D8C8B5]">
      <div className="mx-auto flex max-w-[1080px] flex-wrap items-center justify-between gap-4 border-t-2 border-[#3A3836] pt-7">
        <Logo tone="light" size={28} />
        <span>
          {brand.tagline} · © {brand.name}
        </span>
        <nav className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/katalog" className="hover:text-white">
            Katalog
          </Link>
          <Link href="/faq" className="hover:text-white">
            FAQ
          </Link>
          <Link href="/syarat" className="hover:text-white">
            Syarat
          </Link>
          <Link href="/privasi" className="hover:text-white">
            Privasi
          </Link>
          <Link href="/refund" className="hover:text-white">
            Refund
          </Link>
          <Link href="/kontak" className="hover:text-white">
            Kontak
          </Link>
        </nav>
      </div>
    </footer>
  );
}
