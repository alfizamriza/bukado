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

/** Link Spotify yang boleh dipakai di isian playlist: playlist, album, atau lagu. */
export const SPOTIFY_LINK_PATTERN = "^https:\\/\\/open\\.spotify\\.com\\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\\/)?(?:playlist|album|track)\\/[A-Za-z0-9]{22}\\/?(?:\\?[^\\s]*)?$";

export type SpotifyEntity = { kind: "playlist" | "album" | "track"; id: string };

/** Jenis dan ID dari link Spotify. null bila bukan link playlist, album, atau lagu. */
export function parseSpotifyEntity(input: string): SpotifyEntity | null {
  const v = input.trim();
  if (!new RegExp(SPOTIFY_LINK_PATTERN).test(v)) return null;
  const m = /\/(playlist|album|track)\/([A-Za-z0-9]{22})/.exec(v)!;
  return { kind: m[1] as SpotifyEntity["kind"], id: m[2]! };
}

export const spotifyEntityEmbedUrl = (e: SpotifyEntity) => `https://open.spotify.com/embed/${e.kind}/${e.id}?utm_source=bukado`;

/** Satu hasil pencarian lagu Spotify (Web API). */
export type SpotifyTrack = {
  id: string;
  name: string;
  artists: string;
  album: string;
  cover: string | null;
  durationMs: number;
};
