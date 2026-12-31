"use client";

import { useEffect, useState } from "react";
import { LoadingButton } from "@/components/ui/LoadingButton";
import { checkSpotify } from "@/app/(app)/editor/[projectId]/actions";
import { SpotifySearch } from "@/components/spotify/SpotifySearch";
import { spotifyTrackUrl } from "@/lib/spotify";

type Info = { title: string; thumbnail: string | null };

/** Cari atau tempel link lagu Spotify → disimpan sebagai ID lagu di theme.spotify. */
export function SpotifyInput({ value, onChange, searchEnabled = false }: { value: string | null; onChange: (id: string | null) => void; searchEnabled?: boolean }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<Record<string, Info>>({});
  const current = value ? info[value] : undefined;

  // Judul lagu yang sudah tersimpan (sekali per ID).
  useEffect(() => {
    if (!value || info[value]) return;
    let cancelled = false;
    checkSpotify({ url: value }).then((r) => {
      if (!cancelled && r.ok) setInfo((m) => ({ ...m, [r.id]: { title: r.title, thumbnail: r.thumbnail } }));
    });
    return () => {
      cancelled = true;
    };
  }, [value, info]);

  const submit = async () => {
    if (!text.trim()) return;
    setBusy(true);
    setError(null);
    const r = await checkSpotify({ url: text });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setInfo((m) => ({ ...m, [r.id]: { title: r.title, thumbnail: r.thumbnail } }));
    setText("");
    onChange(r.id);
  };

  if (value) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-[#1ed760]/15 p-2.5">
        {current?.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element -- sampul album dari Spotify (oEmbed)
          <img src={current.thumbnail} alt="" className="h-11 w-11 rounded-lg object-cover" />
        ) : (
          <span className="grid h-11 w-11 place-items-center rounded-lg bg-[#1ed760] text-lg text-white" aria-hidden="true">
            ♪
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-ink">{current?.title ?? "Lagu Spotify"}</p>
          <a href={spotifyTrackUrl(value)} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-primary hover:underline">
            Buka di Spotify
          </a>
        </div>
        <button type="button" className="btn btn-outline px-3 py-1.5 text-xs" onClick={() => onChange(null)}>
          Hapus
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-1.5">
      {searchEnabled ? (
        <>
          <SpotifySearch
            onPick={(t) => {
              setInfo((m) => ({ ...m, [t.id]: { title: `${t.name} · ${t.artists}`, thumbnail: t.cover } }));
              setError(null);
              onChange(t.id);
            }}
          />
          <p className="text-center text-[11px] font-bold uppercase tracking-widest text-muted">atau tempel link</p>
        </>
      ) : null}
      <div className="flex gap-2">
        <input
          className="field flex-1"
          inputMode="url"
          placeholder="https://open.spotify.com/track/…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void submit();
            }
          }}
          aria-label="Link lagu Spotify"
          aria-invalid={error ? true : undefined}
        />
        <LoadingButton className="btn btn-outline px-3 py-2 text-sm" onClick={submit} pending={busy} pendingText="Mengecek…" disabled={!text.trim()}>
          Pasang
        </LoadingButton>
      </div>
      {error ? (
        <p className="text-xs font-medium text-accent-600" role="alert">
          {error}
        </p>
      ) : (
        <p className="text-xs text-muted">Di Spotify: Bagikan → Salin link lagu. Lagu mulai saat tamu pertama kali mengetuk layar; tanpa akun Spotify hanya terdengar cuplikan 30 detik.</p>
      )}
    </div>
  );
}
