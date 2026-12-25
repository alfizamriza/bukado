import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isGuestOnlyPath, isProtectedPath } from "@/lib/safe-redirect";
import { RESERVED_SLUGS } from "@/lib/slug";

/** Path satu segmen yang mungkin link hadiah, mis. /raka-nadia. */
const GIFT_PATH = /^\/([a-z0-9]+(?:-[a-z0-9]+)*)$/;

/**
 * Proxy (Next.js 16, dulu "middleware"):
 * 1. Menyegarkan cookie sesi Supabase di setiap request.
 * 2. Cek optimistis: route terlindungi → /masuk bila belum login.
 * 3. Link hadiah dengan slug lama → redirect 308 ke slug baru. Harus di sini
 *    karena halaman yang sudah mulai streaming tidak bisa lagi mengubah status HTTP.
 * Otorisasi sebenarnya (termasuk role admin) tetap dicek di server
 * (src/lib/auth.ts) dan oleh RLS di database.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    // Env belum diisi: biarkan halaman publik tetap jalan; halaman terlindungi
    // akan menampilkan pesan konfigurasi dari server.
    return response;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // Jangan menaruh kode di antara createServerClient dan getClaims().
  let isLoggedIn = false;
  try {
    const { data } = await supabase.auth.getClaims();
    isLoggedIn = Boolean(data?.claims?.sub);
  } catch {
    isLoggedIn = false; // Supabase tidak terjangkau → perlakukan sebagai tamu.
  }

  const { pathname, search } = request.nextUrl;

  if (!isLoggedIn && isProtectedPath(pathname)) {
    const target = request.nextUrl.clone();
    target.pathname = "/masuk";
    target.search = `?next=${encodeURIComponent(pathname + search)}`;
    return withCookies(NextResponse.redirect(target), response);
  }

  // JWT bisa masih valid walau sesinya sudah dicabut (logout di perangkat lain,
  // ganti sandi). Halaman server memakai getUser() yang terverifikasi; kalau di
  // sini hanya mengandalkan JWT, /masuk ↔ /dashboard bisa saling mengalihkan
  // tanpa akhir. Jadi sebelum mengusir "tamu" dari halaman tamu, verifikasi ke server.
  if (isLoggedIn && isGuestOnlyPath(pathname)) {
    const { data, error } = await supabase.auth.getUser().catch(() => ({ data: { user: null }, error: true }));
    isLoggedIn = Boolean(!error && data.user);
  }

  if (isLoggedIn && isGuestOnlyPath(pathname)) {
    const target = request.nextUrl.clone();
    target.pathname = "/dashboard";
    target.search = "";
    return withCookies(NextResponse.redirect(target), response);
  }

  const gift = GIFT_PATH.exec(pathname);
  if (gift && gift[1]!.length >= 3 && gift[1]!.length <= 40 && !RESERVED_SLUGS.has(gift[1]!)) {
    try {
      const { data: target } = await supabase.rpc("resolve_slug", { p_slug: gift[1]! });
      if (typeof target === "string" && target && target !== gift[1]) {
        const url = request.nextUrl.clone();
        url.pathname = `/${target}`;
        return withCookies(NextResponse.redirect(url, 308), response);
      }
    } catch {
      // DB tidak terjangkau: biarkan halaman yang menangani.
    }
  }

  return response;
}

/** Bawa cookie sesi yang baru disegarkan ke response redirect. */
function withCookies(redirect: NextResponse, from: NextResponse) {
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  matcher: [
    // Semua path kecuali aset statis, gambar, dan webhook pembayaran.
    "/((?!_next/static|_next/image|api/midtrans|icon.svg|brand/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3|woff2?)$).*)",
  ],
};
