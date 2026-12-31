import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GoogleButton } from "../GoogleButton";
import { LoginForm } from "./LoginForm";
import { DemoNotice, Divider, FormSkeleton } from "../parts";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Masuk" };

const ERRORS: Record<string, string> = {
  oauth: "Gagal masuk dengan Google. Coba lagi.",
  google: "Login Google belum bisa dipakai. Coba email dan kata sandi.",
  link: "Link sudah kedaluwarsa atau tidak valid. Silakan masuk atau minta link baru.",
};

export default function LoginPage({ searchParams }: PageProps<"/masuk">) {
  return (
    <>
      <h1 className="text-4xl font-extrabold text-ink">Selamat datang lagi!</h1>
      <p className="mt-2 text-muted">Masuk untuk memakai template dan mengelola kadomu.</p>
      <div className="card mt-8 grid gap-5 p-6 sm:p-8">
        <Suspense fallback={<FormSkeleton />}>
          <LoginContent searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function LoginContent({ searchParams }: Pick<PageProps<"/masuk">, "searchParams">) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const errorKey = typeof params.error === "string" ? params.error : undefined;
  const signupHref = next === "/dashboard" ? "/daftar" : `/daftar?next=${encodeURIComponent(next)}`;

  return (
    <>
      <DemoNotice next={next} />
      <GoogleButton next={next} />
      <Divider />
      <LoginForm next={next} initialError={errorKey ? ERRORS[errorKey] : undefined} />
      <p className="text-center text-sm text-muted">
        Belum punya akun?{" "}
        <Link href={signupHref} className="font-bold text-primary hover:underline">
          Daftar gratis
        </Link>
      </p>
    </>
  );
}
