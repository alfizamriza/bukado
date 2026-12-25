import Link from "next/link";
import { LogoMark } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-primary bg-dots px-4 text-center text-white">
      <div className="grid justify-items-center gap-5">
        <div className="grid h-36 w-36 rotate-[-6deg] place-items-center rounded-[2rem] bg-white shadow-[0_10px_0_var(--brand-primary-900)]">
          <LogoMark size={88} />
        </div>
        <h1 className="title-shadow text-5xl font-extrabold">Kadonya tidak ditemukan</h1>
        <p className="max-w-md text-white/80">
          Halaman yang kamu cari tidak ada atau sudah dipindahkan. Coba periksa lagi link-nya.
        </p>
        <Link href="/" className="btn btn-sun">
          Kembali ke beranda
        </Link>
      </div>
    </main>
  );
}
