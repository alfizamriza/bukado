"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SPOTIFY_TRACK_ID } from "@/lib/spotify";
import { SpotifyEmbed, type SpotifyHandle } from "../shared/SpotifyEmbed";

/**
 * Musik latar berbentuk kapsul di atas layar. `hold` menjeda musik selama
 * rekaman suara atau playlist dibuka, lalu melanjutkannya lagi.
 */
export function Music({ src, spotify, auto, hold }: { src?: string | null; spotify?: string | null; auto: boolean; hold: boolean }) {
  const track = spotify && SPOTIFY_TRACK_ID.test(spotify) ? spotify : null;
  const audio = useRef<HTMLAudioElement>(null);
  const embed = useRef<SpotifyHandle>(null);
  const [playing, setPlaying] = useState(false);
  const [open, setOpen] = useState(false);
  const wasPlaying = useRef(false);
  const live = useRef(false);

  const report = useCallback((on: boolean) => {
    live.current = on;
    setPlaying(on);
  }, []);

  // Browser melarang suara sebelum ada ketukan: mulai pada gestur pertama.
  useEffect(() => {
    if (!auto || (!src && !track)) return;
    const events = ["pointerup", "touchend", "keydown"] as const;
    const go = (e: Event) => {
      if ((e.target as Element | null)?.closest?.("[data-kb-music]")) return off();
      if (track) {
        embed.current?.play();
        off();
      } else audio.current?.play().then(off, () => undefined); // ditolak: coba lagi di gestur berikutnya
    };
    const off = () => events.forEach((n) => window.removeEventListener(n, go, true));
    events.forEach((n) => window.addEventListener(n, go, true));
    return off;
  }, [auto, src, track]);

  useEffect(() => {
    if (hold) {
      wasPlaying.current = live.current;
      audio.current?.pause();
      embed.current?.pause();
    } else if (wasPlaying.current) {
      wasPlaying.current = false;
      audio.current?.play().catch(() => undefined);
      embed.current?.resume();
    }
  }, [hold]);

  if (!src && !track) return null;
  return (
    <div className="kb-music" data-kb-music>
      {track ? (
        <div className={`kb-music-panel ${open ? "open" : ""}`} inert={!open}>
          <SpotifyEmbed id={track} ref={embed} onPlayingChange={report} height={80} />
        </div>
      ) : (
        <audio ref={audio} src={src ?? undefined} loop preload="auto" onPlay={() => report(true)} onPause={() => report(false)} />
      )}
      <button
        type="button"
        aria-label={track ? (open ? "Sembunyikan pemutar lagu" : "Tampilkan pemutar lagu") : playing ? "Jeda musik" : "Putar musik"}
        aria-expanded={track ? open : undefined}
        onClick={() => {
          if (track) return setOpen((o) => !o);
          const a = audio.current;
          if (a?.paused) a.play().catch(() => undefined);
          else a?.pause();
        }}
      >
        <span className={`kb-eq ${playing ? "on" : ""}`} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        {track ? (open ? "Tutup" : "Lagu kita") : playing ? "Jeda musik" : "Putar musik"}
      </button>
    </div>
  );
}
