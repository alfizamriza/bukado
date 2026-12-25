import "server-only";
import { headers } from "next/headers";

/**
 * Origin situs untuk link redirect (OAuth, email konfirmasi, reset sandi).
 * Pakai NEXT_PUBLIC_SITE_URL bila diisi (disarankan di produksi agar tidak
 * bergantung pada header Host), selain itu dari header request.
 */
export async function getOrigin(): Promise<string> {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
