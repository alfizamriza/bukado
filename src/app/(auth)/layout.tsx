import { brand } from "@brand";
import { Logo } from "@/components/brand/Logo";
import { HeroIllustration } from "@/components/meja/Doodle";

/** Tata letak halaman auth: panel ilustrasi arang + kartu form. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden bg-primary-900 p-10 text-bg lg:flex lg:flex-col">
        <Logo tone="light" />
        <div className="my-auto w-full max-w-lg self-center">
          <div className="sheet paper-grid rotate-[-2deg] px-10 pb-8 pt-12 text-[var(--brand-primary)]">
            <HeroIllustration />
          </div>
          <h2 className="mt-10 text-6xl">{brand.tagline}</h2>
          <p className="mt-3 text-lg text-bg/85">{brand.description}</p>
        </div>
        <p className="text-sm text-bg/70">© {brand.name}</p>
      </aside>

      <main className="flex flex-col px-5 py-8 sm:px-10">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto my-auto w-full max-w-md py-10">{children}</div>
      </main>
    </div>
  );
}
