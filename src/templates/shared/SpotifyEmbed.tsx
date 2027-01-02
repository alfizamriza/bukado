"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

/*
 * Player Spotify resmi lewat Spotify iFrame API (tanpa API key):
 * https://developer.spotify.com/documentation/embeds/references/iframe-api
 * Dengan API ini halaman bisa memerintah player untuk mulai memutar, sehingga
 * lagu bisa langsung jalan pada ketukan pertama tamu. Browser tetap melarang
 * suara sebelum ada interaksi, dan Safari iPhone bisa tetap meminta tamu
 * menekan play. Tamu tanpa akun Spotify hanya mendengar cuplikan 30 detik.
 */

type Controller = {
  play: () => void;
  togglePlay: () => void;
  pause: () => void;
  resume: () => void;
  destroy: () => void;
  addListener: (event: "ready" | "playback_update", cb: (e: { data?: { isPaused?: boolean } }) => void) => void;
};
type IFrameAPI = {
  createController: (el: HTMLElement, opts: { uri: string; width?: string | number; height?: string | number }, cb: (c: Controller) => void) => void;
};

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: IFrameAPI) => void;
    __bukadoSpotifyApi?: IFrameAPI;
  }
}

let apiPromise: Promise<IFrameAPI> | null = null;

/** Muat skrip iFrame API sekali untuk seluruh halaman. */
function loadSpotifyApi(): Promise<IFrameAPI> {
  if (window.__bukadoSpotifyApi) return Promise.resolve(window.__bukadoSpotifyApi);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise<IFrameAPI>((resolve, reject) => {
    const prev = window.onSpotifyIframeApiReady;
    window.onSpotifyIframeApiReady = (api) => {
      window.__bukadoSpotifyApi = api;
      prev?.(api);
      resolve(api);
    };
    const s = document.createElement("script");
    s.src = "https://open.spotify.com/embed/iframe-api/v1";
    s.async = true;
    s.onerror = () => {
      apiPromise = null;
      reject(new Error("Gagal memuat player Spotify."));
    };
    document.head.appendChild(s);
  });
  return apiPromise;
}

export type SpotifyHandle = {
  /** Mulai putar (panggil di dalam gestur tamu). Bila player belum siap, diputar begitu siap. */
  play: () => void;
  pause: () => void;
  /** Lanjutkan dari titik jeda (bukan dari awal). */
  resume: () => void;
};

export function SpotifyEmbed({
  id,
  height = 152,
  ref,
  onPlayingChange,
}: {
  id: string;
  height?: number;
  ref?: Ref<SpotifyHandle>;
  onPlayingChange?: (playing: boolean) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const controller = useRef<Controller | null>(null);
  const pending = useRef(false);
  const onChange = useRef(onPlayingChange);
  useEffect(() => {
    onChange.current = onPlayingChange;
  }, [onPlayingChange]);

  useImperativeHandle(ref, () => ({
    play: () => {
      if (controller.current) controller.current.play();
      else pending.current = true;
    },
    pause: () => {
      pending.current = false;
      controller.current?.pause();
    },
    resume: () => controller.current?.resume(),
  }));

  useEffect(() => {
    const host = box.current;
    if (!host) return;
    let alive = true;
    // API mengganti elemen target dengan iframe, jadi target dibuat di luar React.
    const target = document.createElement("div");
    host.appendChild(target);
    loadSpotifyApi()
      .then((api) => {
        if (!alive) return;
        api.createController(target, { uri: `spotify:track:${id}`, width: "100%", height }, (c) => {
          if (!alive) return c.destroy();
          controller.current = c;
          c.addListener("ready", () => {
            if (pending.current) {
              pending.current = false;
              c.play();
            }
          });
          c.addListener("playback_update", (e) => onChange.current?.(e.data?.isPaused === false));
        });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
      controller.current?.destroy();
      controller.current = null;
      host.replaceChildren();
    };
  }, [id, height]);

  return <div ref={box} style={{ minHeight: height, borderRadius: 12, overflow: "hidden" }} />;
}
