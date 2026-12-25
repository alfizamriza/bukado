import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";
import type { Database } from "./database.types";

/**
 * Klien dengan SECRET KEY: MELEWATI RLS.
 * Hanya untuk kode server tepercaya (webhook pembayaran, aksi admin yang sudah
 * dicek requireAdmin()). Jangan pernah dipakai dengan input yang belum divalidasi.
 */
export function createAdminClient() {
  return createClient<Database>(publicEnv().NEXT_PUBLIC_SUPABASE_URL, serverEnv().SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
