import "server-only";
import { spotifyEnv } from "@/lib/env.server";
import { SPOTIFY_TRACK_ID, type SpotifyTrack } from "@/lib/spotify";

/*
 * Spotify Web API — cari lagu (Client Credentials flow).
 * https://developer.spotify.com/documentation/web-api/tutorials/client-credentials-flow
 * Token aplikasi (berlaku ~1 jam) di-cache di memori server.
 */

export type { SpotifyTrack };

let token: { value: string; expiresAt: number } | null = null;
/**
 * Spotify menolak akses (403, mis. pemilik app belum Premium) → kotak cari
 * disembunyikan sementara agar user tidak terus melihat pencarian yang gagal.
 */
let blockedUntil = 0;
const BLOCK_MS = 60 * 60 * 1000;

export function isSpotifySearchConfigured(): boolean {
  return spotifyEnv() !== null && Date.now() >= blockedUntil;
}

async function appToken(): Promise<string> {
  if (token && Date.now() < token.expiresAt) return token.value;
  const env = spotifyEnv();
  if (!env) throw new Error("Spotify belum dikonfigurasi.");
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${env.clientId}:${env.clientSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`Token Spotify ditolak (${res.status}).`);
  const body = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!body.access_token) throw new Error("Token Spotify kosong.");
  // Perbarui 60 detik sebelum kedaluwarsa.
  token = { value: body.access_token, expiresAt: Date.now() + Math.max(60, (body.expires_in ?? 3600) - 60) * 1000 };
  return token.value;
}

type ApiTrack = {
  id?: string;
  name?: string;
  duration_ms?: number;
  artists?: { name?: string }[];
  album?: { name?: string; images?: { url?: string; width?: number }[] };
};

/** Cari lagu di katalog Spotify (pasar Indonesia). */
export async function searchTracks(query: string, limit = 8): Promise<SpotifyTrack[]> {
  const q = query.trim().slice(0, 100);
  if (!q) return [];
  const url = `https://api.spotify.com/v1/search?${new URLSearchParams({ q, type: "track", limit: String(limit), market: "ID" })}`;
  const run = async () =>
    fetch(url, { headers: { Authorization: `Bearer ${await appToken()}` }, cache: "no-store", signal: AbortSignal.timeout(6000) });
  let res = await run();
  if (res.status === 401) {
    // Token dicabut/kedaluwarsa lebih awal → minta baru sekali.
    token = null;
    res = await run();
  }
  if (res.status === 403) {
    blockedUntil = Date.now() + BLOCK_MS;
    console.warn("[spotify] Pencarian ditolak (403). Spotify mewajibkan pemilik app punya Premium aktif. Kotak cari disembunyikan 1 jam.");
  }
  if (!res.ok) throw new Error(`Pencarian Spotify gagal (${res.status}).`);
  const body = (await res.json()) as { tracks?: { items?: ApiTrack[] } };
  return (body.tracks?.items ?? []).flatMap((t) => {
    if (!t.id || !SPOTIFY_TRACK_ID.test(t.id) || !t.name) return [];
    const images = [...(t.album?.images ?? [])].sort((a, b) => (a.width ?? 0) - (b.width ?? 0));
    const cover = images.find((i) => (i.width ?? 0) >= 64)?.url ?? images[0]?.url ?? null;
    return [
      {
        id: t.id,
        name: t.name.slice(0, 120),
        artists: (t.artists ?? []).map((a) => a.name).filter(Boolean).join(", ").slice(0, 120),
        album: (t.album?.name ?? "").slice(0, 120),
        cover: cover && cover.startsWith("https://") ? cover : null,
        durationMs: t.duration_ms ?? 0,
      },
    ];
  });
}
