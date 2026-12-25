"use server";

import { getCurrentUser } from "@/lib/auth";
import type { SpotifyTrack } from "@/lib/spotify";
import { isSpotifySearchConfigured, searchTracks } from "@/lib/spotify-api";

export type SpotifySearchResult = { ok: true; tracks: SpotifyTrack[] } | { ok: false; error: string };

/** Batas sederhana per user: 30 pencarian per menit (melindungi kuota Spotify). */
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 30;
const hits = new Map<string, number[]>();

/** Cari lagu Spotify — hanya untuk user yang login (editor & admin). */
export async function searchSpotify(input: { q: string }): Promise<SpotifySearchResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." };
  if (!isSpotifySearchConfigured()) return { ok: false, error: "Pencarian Spotify belum diaktifkan." };
  const q = typeof input.q === "string" ? input.q.trim().slice(0, 100) : "";
  if (q.length < 2) return { ok: true, tracks: [] };

  const now = Date.now();
  const recent = (hits.get(user.id) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return { ok: false, error: "Terlalu banyak pencarian. Coba lagi sebentar lagi." };
  recent.push(now);
  hits.set(user.id, recent);
  if (hits.size > 5_000) hits.clear();

  try {
    return { ok: true, tracks: await searchTracks(q) };
  } catch {
    return { ok: false, error: "Spotify sedang tidak bisa dihubungi. Tempel link lagu sebagai gantinya." };
  }
}
