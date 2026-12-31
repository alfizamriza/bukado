import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GoogleButton } from "../GoogleButton";
import { DemoNotice, Divider, FormSkeleton } from "../parts";
import { SignupForm } from "./SignupForm";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Daftar" };

export default function SignupPage({ searchParams }: PageProps<"/daftar">) {
  return (
    <>
      <h1 className="text-4xl font-extrabold text-ink">Bikin akun, yuk!</h1>
      <p className="mt-2 text-muted">Gratis. Kamu baru bayar saat memakai template.</p>
      <div className="card mt-8 grid gap-5 p-6 sm:p-8">
        <Suspense fallback={<FormSkeleton />}>
          <SignupContent searchParams={searchParams} />
        </Suspense>
      </div>
      <p className="mt-6 text-center text-xs text-muted">
        Dengan mendaftar, kamu menyetujui{" "}
        <Link href="/syarat" className="underline">
          Syarat
        </Link>{" "}
        dan{" "}
        <Link href="/privasi" className="underline">
          Kebijakan Privasi
        </Link>
        .
      </p>
    </>
  );
}

async function SignupContent({ searchParams }: Pick<PageProps<"/daftar">, "searchParams">) {
  const next = safeNextPath((await searchParams).next);
  const loginHref = next === "/dashboard" ? "/masuk" : `/masuk?next=${encodeURIComponent(next)}`;
  return (
    <>
      <DemoNotice next={next} />
      <GoogleButton next={next} label="Daftar dengan Google" />
      <Divider />
      <SignupForm next={next} />
      <p className="text-center text-sm text-muted">
        Sudah punya akun?{" "}
        <Link href={loginHref} className="font-bold text-primary hover:underline">
          Masuk
        </Link>
      </p>
    </>
  );
}
