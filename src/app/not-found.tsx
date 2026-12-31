import Link from "next/link";
import { Illustration } from "@/components/meja/Doodle";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-primary-900 px-4 text-center text-bg">
      <div className="grid justify-items-center gap-5">
        <div className="sheet paper-grid grid rotate-[-3deg] px-8 py-7 place-items-center text-[var(--brand-primary)]">
          <Illustration name="kosong" className="aspect-[800/759] w-52" />
        </div>
        <h1 className="text-6xl">Kadonya tidak ditemukan</h1>
        <p className="max-w-md text-bg/85">
          Halaman yang kamu cari tidak ada atau sudah dipindahkan. Coba periksa lagi link-nya.
        </p>
        <Link href="/" className="btn btn-primary">
          Kembali ke beranda
        </Link>
      </div>
    </main>
  );
}
