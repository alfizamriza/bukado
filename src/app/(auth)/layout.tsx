import { brand } from "@brand";
import { Logo, LogoMark } from "@/components/brand/Logo";

/** Tata letak halaman auth: panel ilustrasi ungu + kartu form. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen bg-bg lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-primary bg-dots p-10 text-white lg:flex lg:flex-col">
        <Logo tone="light" />
        <div className="my-auto max-w-md">
          <div className="relative mb-10 h-56 w-56">
            <div className="absolute inset-0 rotate-[-8deg] rounded-[2.5rem] bg-white/10" />
            <div className="absolute inset-6 grid place-items-center rounded-[2rem] bg-white shadow-[0_10px_0_var(--brand-primary-900)]">
              <LogoMark size={120} />
            </div>
          </div>
          <h2 className="title-shadow text-5xl font-extrabold leading-[0.95]">{brand.tagline}</h2>
          <p className="mt-4 text-lg text-white/80">{brand.description}</p>
        </div>
        <p className="text-sm text-white/60">© {brand.name}</p>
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
