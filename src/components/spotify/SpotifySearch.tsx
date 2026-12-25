"use client";

import { useEffect, useId, useRef, useState } from "react";
import { searchSpotify } from "@/app/_actions/spotify";
import type { SpotifyTrack } from "@/lib/spotify";

const fmt = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;

/**
 * Kotak "cari lagu Spotify": ketik judul/penyanyi → pilih dari daftar.
 * Hasil diambil lewat server (Web API, Client Credentials); kunci tidak pernah ke browser.
 */
export function SpotifySearch({ onPick }: { onPick: (track: SpotifyTrack) => void }) {
  const listId = useId();
  const [q, setQ] = useState("");
  const [tracks, setTracks] = useState<SpotifyTrack[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const seq = useRef(0);

  // Cari otomatis 350 ms setelah berhenti mengetik; abaikan hasil yang sudah usang.
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const my = ++seq.current;
    const t = setTimeout(async () => {
      setBusy(true);
      const r = await searchSpotify({ q: term });
      if (my !== seq.current) return;
      setBusy(false);
      setActive(-1);
      if (r.ok) {
        setTracks(r.tracks);
        setError(r.tracks.length ? null : "Lagu tidak ditemukan.");
      } else {
        setTracks([]);
        setError(r.error);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const pick = (t: SpotifyTrack) => {
    onPick(t);
    setQ("");
    setTracks([]);
    setError(null);
  };
  const shown = q.trim().length >= 2 ? tracks : [];

  return (
    <div className="relative grid gap-1.5">
      <input
        type="search"
        className="field"
        placeholder="🔍 Cari judul lagu atau penyanyi…"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          if (e.target.value.trim().length < 2) {
            setTracks([]);
            setError(null);
          }
        }}
        onKeyDown={(e) => {
          if (!shown.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(shown.length - 1, a + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(0, a - 1));
          } else if (e.key === "Enter" && active >= 0) {
            e.preventDefault();
            pick(shown[active]!);
          } else if (e.key === "Escape") {
            setTracks([]);
          }
        }}
        role="combobox"
        aria-expanded={shown.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-label="Cari lagu Spotify"
      />
      {busy ? <p className="text-xs text-muted">Mencari…</p> : null}
      {error && !busy ? (
        <p className="text-xs font-medium text-accent-600" role="alert">
          {error}
        </p>
      ) : null}
      {shown.length ? (
        <ul id={listId} role="listbox" className="grid max-h-72 gap-1 overflow-y-auto rounded-2xl bg-white p-1.5 shadow-lg ring-1 ring-lavender">
          {shown.map((t, i) => (
            <li key={t.id} role="option" aria-selected={i === active}>
              <button
                type="button"
                onClick={() => pick(t)}
                onMouseEnter={() => setActive(i)}
                className={`flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition ${i === active ? "bg-lavender/70" : "hover:bg-lavender/50"}`}
              >
                {t.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element -- sampul album dari CDN Spotify
                  <img src={t.cover} alt="" className="h-10 w-10 shrink-0 rounded-md object-cover" loading="lazy" />
                ) : (
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-[#1ed760] text-white" aria-hidden="true">
                    ♪
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-ink">{t.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {t.artists}
                    {t.album ? ` · ${t.album}` : ""}
                  </span>
                </span>
                <span className="shrink-0 text-xs tabular-nums text-muted">{fmt(t.durationMs)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
