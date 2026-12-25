/**
 * Membersihkan parameter `next` agar hanya mengarah ke path internal.
 * Mencegah open redirect seperti `//evil.com`, `/\evil.com`, `https://evil.com`.
 */
export function safeNextPath(next: unknown, fallback = "/dashboard"): string {
  if (typeof next !== "string" || next.length === 0 || next.length > 512) return fallback;
  if (!next.startsWith("/")) return fallback;
  if (next.startsWith("//") || next.startsWith("/\\")) return fallback;
  // Tolak karakter kontrol / whitespace yang bisa dipakai untuk mengakali parser URL.
  if (/[\u0000-\u001F\u007F\s\\]/.test(next)) return fallback;
  try {
    const url = new URL(next, "http://bukado.local");
    if (url.origin !== "http://bukado.local") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

/** Route yang wajib login. Dipakai proxy (cek optimistis) — pengecekan utama tetap di server. */
export const PROTECTED_PREFIXES = ["/dashboard", "/editor", "/pratinjau", "/beli", "/bayar", "/admin"] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/** Halaman auth: user yang sudah login diarahkan ke dashboard. */
export const GUEST_ONLY_PATHS = ["/masuk", "/daftar", "/lupa-sandi"] as const;

export function isGuestOnlyPath(pathname: string): boolean {
  return (GUEST_ONLY_PATHS as readonly string[]).includes(pathname);
}
