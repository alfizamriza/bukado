import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { publicEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Klien Supabase untuk Server Components, Server Actions, dan Route Handlers.
 * Bertindak sebagai user yang login (RLS berlaku).
 */
export async function createClient() {
  // cookies() + connection() lebih dulu: render dihentikan di sini saat
  // prerender (build maupun runtime prefetch), sehingga Supabase — yang memakai
  // Date.now() untuk cek kedaluwarsa token — hanya berjalan per request nyata.
  const cookieStore = await cookies();
  await connection();
  const env = publicEnv();

  return createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Dipanggil dari Server Component (cookie read-only). Aman diabaikan:
          // proxy.ts yang memperbarui cookie sesi di setiap request.
        }
      },
    },
  });
}
