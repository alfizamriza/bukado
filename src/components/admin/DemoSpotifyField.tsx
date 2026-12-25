"use client";

import { useState } from "react";
import { SpotifySearch } from "@/components/spotify/SpotifySearch";
import { spotifyTrackUrl } from "@/lib/spotify";

/**
 * Field "musik demo Spotify" di form admin template: cari lagu atau tempel link.
 * Nilai dikirim sebagai `demo_spotify` (link); server memvalidasi & menyimpan ID-nya.
 */
export function DemoSpotifyField({ initialId, searchEnabled }: { initialId: string | null; searchEnabled: boolean }) {
  const [link, setLink] = useState(initialId ? spotifyTrackUrl(initialId) : "");
  const [picked, setPicked] = useState<{ title: string; cover: string | null } | null>(null);

  return (
    <div className="grid gap-1.5 text-xs font-bold text-muted">
      <span>atau lagu Spotify</span>
      {searchEnabled ? (
        <SpotifySearch
          onPick={(t) => {
            setLink(spotifyTrackUrl(t.id));
            setPicked({ title: `${t.name} · ${t.artists}`, cover: t.cover });
          }}
        />
      ) : null}
      {picked ? (
        <span className="flex items-center gap-2 rounded-xl bg-[#1ed760]/15 p-1.5 text-ink">
          {picked.cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- sampul album dari CDN Spotify
            <img src={picked.cover} alt="" className="h-8 w-8 rounded object-cover" />
          ) : null}
          <span className="min-w-0 flex-1 truncate">{picked.title}</span>
        </span>
      ) : null}
      <input
        name="demo_spotify"
        type="url"
        inputMode="url"
        placeholder="https://open.spotify.com/track/…"
        value={link}
        onChange={(e) => {
          setLink(e.target.value);
          setPicked(null);
        }}
        className="field"
        aria-label="Link lagu Spotify untuk demo"
      />
    </div>
  );
}
