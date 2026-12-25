/*
 * Lagu Spotify lewat player embed resmi (open.spotify.com/embed). Tidak butuh
 * kunci API. Yang disimpan hanya ID lagu (22 karakter base62), jadi URL embed
 * selalu dibangun dari host tetap — input user tidak pernah dipakai sebagai URL.
 */

export const SPOTIFY_TRACK_ID = /^[A-Za-z0-9]{22}$/;

/** Ambil ID lagu dari link/URI Spotify. null bila bukan link lagu yang valid. */
export function parseSpotifyTrack(input: string): string | null {
  const v = input.trim();
  if (SPOTIFY_TRACK_ID.test(v)) return v;
  const uri = /^spotify:track:([A-Za-z0-9]{22})$/.exec(v);
  if (uri) return uri[1]!;
  let url: URL;
  try {
    url = new URL(v);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.hostname !== "open.spotify.com") return null;
  // /track/ID, /intl-id/track/ID, /embed/track/ID
  const m = /^\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:embed\/)?track\/([A-Za-z0-9]{22})\/?$/i.exec(url.pathname);
  return m ? m[1]! : null;
}

export const spotifyTrackUrl = (id: string) => `https://open.spotify.com/track/${id}`;
export const spotifyEmbedUrl = (id: string) => `https://open.spotify.com/embed/track/${id}?utm_source=bukado`;

/** Satu hasil pencarian lagu Spotify (Web API). */
export type SpotifyTrack = {
  id: string;
  name: string;
  artists: string;
  album: string;
  cover: string | null;
  durationMs: number;
};
