"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useInView } from "@/components/motion/Reveal";
import { SPOTIFY_TRACK_ID } from "@/lib/spotify";
import { SpotifyEmbed, type SpotifyHandle } from "./SpotifyEmbed";
import { wibToEpoch } from "./helpers";

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Teks diketik huruf demi huruf saat terlihat. */
export function Typewriter({ text, speed = 28, className }: { text: string; speed?: number; className?: string }) {
  const { ref, inView } = useInView<HTMLParagraphElement>(0.4);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (prefersReducedMotion()) {
      const t = setTimeout(() => setCount(text.length), 0);
      return () => clearTimeout(t);
    }
    let c = 0;
    const id = setInterval(() => {
      c = Math.min(c + 1, text.length);
      setCount(c);
      if (c >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [inView, text, speed]);
  const done = count >= text.length;
  return (
    <p ref={ref} className={className} style={{ whiteSpace: "pre-line" }} aria-label={text}>
      <span aria-hidden="true">
        {text.slice(0, count)}
        {!done ? <span className="ml-0.5 inline-block w-[2px] animate-pulse bg-current">&nbsp;</span> : null}
      </span>
    </p>
  );
}

/** Hitung mundur ke tanggal (WIB). Dirender di klien saja (butuh jam saat ini). */
export function Countdown({ target, doneText = "Hari yang ditunggu telah tiba!" }: { target: string; doneText?: string }) {
  const epoch = wibToEpoch(target);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  if (epoch === null) return null;
  if (now === null) return <div className="h-20" aria-hidden="true" />;
  const diff = Math.max(0, epoch - now);
  if (diff === 0) return <p className="text-center text-xl font-semibold">{doneText}</p>;
  const parts = [
    ["Hari", Math.floor(diff / 86_400_000)],
    ["Jam", Math.floor(diff / 3_600_000) % 24],
    ["Menit", Math.floor(diff / 60_000) % 60],
    ["Detik", Math.floor(diff / 1000) % 60],
  ] as const;
  return (
    <div className="flex justify-center gap-2 sm:gap-3" role="timer" aria-live="off">
      {parts.map(([label, value]) => (
        <div key={label} className="grid min-w-16 justify-items-center rounded-2xl px-3 py-3" style={{ background: "var(--t-surface)", boxShadow: "0 6px 0 color-mix(in srgb, var(--t-primary) 35%, transparent)" }}>
          <span className="text-3xl font-bold tabular-nums" style={{ fontFamily: "var(--t-heading)", color: "var(--t-primary)" }}>
            {String(value).padStart(2, "0")}
          </span>
          <span className="text-xs" style={{ color: "var(--t-muted)" }}>{label}</span>
        </div>
      ))}
    </div>
  );
}

/** Hujan konfeti sekali jalan. */
export function Confetti({ fire, colors }: { fire: number; colors: string[] }) {
  const [pieces, setPieces] = useState<{ id: number; left: number; delay: number; color: string; size: number; rot: number }[]>([]);
  useEffect(() => {
    if (!fire || prefersReducedMotion()) return;
    const batch = Array.from({ length: 70 }, (_, i) => ({
      id: fire * 1000 + i,
      left: Math.random() * 100,
      delay: Math.random() * 0.6,
      color: colors[i % colors.length]!,
      size: 6 + Math.random() * 8,
      rot: Math.random() * 360,
    }));
    const show = setTimeout(() => setPieces(batch), 0);
    const hide = setTimeout(() => setPieces([]), 3200);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [fire, colors]);
  if (!pieces.length) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="absolute top-[-20px] block rounded-sm"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 0.6,
            background: p.color,
            transform: `rotate(${p.rot}deg)`,
            animation: `bk-confetti 2.6s cubic-bezier(.2,.6,.4,1) ${p.delay}s forwards`,
          }}
        />
      ))}
      <style>{`@keyframes bk-confetti{to{transform:translateY(110vh) rotate(720deg);opacity:.9}}`}</style>
    </div>
  );
}

/**
 * Musik latar. Dua sumber (dipilih salah satu di editor):
 *  - `src`: file MP3 pustaka Bukado → tombol putar melayang, bisa mulai otomatis.
 *  - `spotify`: ID lagu → player resmi Spotify di panel kecil. Dengan autoStart,
 *    lagu mulai diputar pada ketukan pertama tamu (Spotify iFrame API); Safari
 *    iPhone bisa tetap meminta tamu menekan play. Tamu yang tidak login
 *    Spotify mendengar cuplikan 30 detik (aturan Spotify).
 */
export function MusicButton({ src, spotify, autoStart }: { src?: string | null; spotify?: string | null; autoStart?: boolean }) {
  if (spotify && SPOTIFY_TRACK_ID.test(spotify)) return <SpotifyDock id={spotify} autoOpen={autoStart} />;
  return <AudioButton src={src} autoStart={autoStart} />;
}

/**
 * Jalankan `fn` saat gestur pertama tamu (ketuk/klik/tombol). Browser memblokir
 * audio bersuara sebelum ada interaksi, jadi ini cara paling awal yang diizinkan.
 */
function onFirstGesture(fn: (e: Event) => void) {
  const events = ["pointerdown", "touchend", "keydown"] as const;
  const run = (e: Event) => {
    off();
    fn(e);
  };
  const off = () => events.forEach((e) => window.removeEventListener(e, run, true));
  events.forEach((e) => window.addEventListener(e, run, { capture: true, once: true }));
  return off;
}

function AudioButton({ src, autoStart }: { src?: string | null; autoStart?: boolean }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const button = useRef<HTMLButtonElement | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const a = audio.current;
    if (!src || !autoStart || !a) return;
    let off: (() => void) | undefined;
    // Coba putar langsung (berhasil bila browser mengizinkan autoplay);
    // bila diblokir, putar pada ketukan/klik pertama di mana saja.
    a.play()
      .then(() => setPlaying(true))
      .catch(() => {
        off = onFirstGesture((e) => {
          // Ketukan pertama di tombol musik ditangani tombol itu sendiri.
          if (button.current?.contains(e.target as Node)) return;
          if (a.paused) a.play().then(() => setPlaying(true)).catch(() => undefined);
        });
      });
    return () => off?.();
  }, [src, autoStart]);
  if (!src) return null;
  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) a.play().then(() => setPlaying(true)).catch(() => undefined);
    else {
      a.pause();
      setPlaying(false);
    }
  };
  return (
    <>
      <audio ref={audio} src={src} loop preload={autoStart ? "auto" : "none"} />
      <button
        ref={button}
        type="button"
        onClick={toggle}
        aria-label={playing ? "Jeda musik" : "Putar musik"}
        className="fixed bottom-5 right-5 z-40 grid h-12 w-12 place-items-center rounded-full text-xl shadow-lg"
        style={{ background: "var(--t-primary)", color: "var(--t-surface)", animation: playing ? "spin 4s linear infinite" : undefined }}
      >
        {playing ? "♪" : "▶"}
      </button>
    </>
  );
}

function SpotifyDock({ id, autoOpen }: { id: string; autoOpen?: boolean }) {
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  // Mode otomatis: player dimuat sejak awal (tersembunyi) supaya sudah siap
  // saat ketukan pertama. Mode manual: baru dimuat saat panel dibuka.
  const [loaded, setLoaded] = useState(!!autoOpen);
  const player = useRef<SpotifyHandle>(null);
  // Ketukan pertama tamu di mana saja → panel terbuka & lagu langsung diputar.
  useEffect(() => {
    if (!autoOpen) return;
    return onFirstGesture((e) => {
      if ((e.target as Element | null)?.closest?.("[data-spotify-toggle]")) return;
      setOpen(true);
      player.current?.play();
    });
  }, [autoOpen]);
  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
      {loaded ? (
        <div
          className="w-[min(320px,calc(100vw-2.5rem))] overflow-hidden rounded-2xl shadow-2xl transition-all duration-300"
          // Disembunyikan tanpa display:none agar player tetap termuat & siap.
          style={open ? undefined : { position: "absolute", bottom: 0, right: 0, opacity: 0, pointerEvents: "none", transform: "translateY(12px)" }}
          aria-hidden={!open}
        >
          <SpotifyEmbed id={id} ref={player} onPlayingChange={setPlaying} />
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => {
          setLoaded(true);
          setOpen((o) => !o);
        }}
        data-spotify-toggle
        aria-expanded={open}
        aria-label={open ? "Sembunyikan player lagu" : "Tampilkan player lagu"}
        className="grid h-12 w-12 place-items-center rounded-full text-xl shadow-lg"
        style={{ background: "var(--t-primary)", color: "var(--t-surface)", animation: playing && !open ? "spin 4s linear infinite" : undefined }}
      >
        {open ? "×" : "♪"}
      </button>
    </div>
  );
}

/** Foto, atau ilustrasi pengganti bila belum diunggah. */
export function Photo({ src, alt, className, rounded = "1.25rem" }: { src?: string; alt: string; className?: string; rounded?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- URL dari Storage user, ukuran sudah dikompres saat unggah
    return <img src={src} alt={alt} loading="lazy" decoding="async" className={`h-full w-full object-cover ${className ?? ""}`} style={{ borderRadius: rounded }} />;
  }
  return (
    <div
      role="img"
      aria-label={`${alt} (contoh)`}
      className={`relative grid h-full w-full place-items-center overflow-hidden ${className ?? ""}`}
      style={{ borderRadius: rounded, background: "linear-gradient(140deg, color-mix(in srgb, var(--t-accent) 55%, white), color-mix(in srgb, var(--t-primary) 45%, white))" }}
    >
      <svg viewBox="0 0 100 80" className="w-1/2 opacity-80" aria-hidden="true">
        <circle cx="72" cy="22" r="10" fill="white" opacity=".85" />
        <path d="M0 80 L30 38 L50 60 L66 44 L100 80 Z" fill="white" opacity=".7" />
      </svg>
    </div>
  );
}

/** Pembungkus bagian dengan judul. */
export function Block({ title, kicker, children, className }: { title?: string; kicker?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`mx-auto w-full max-w-xl px-5 py-14 ${className ?? ""}`}>
      {kicker ? (
        <p className="mb-1 text-center text-xs font-bold uppercase tracking-[0.3em]" style={{ color: "var(--t-accent)" }}>
          {kicker}
        </p>
      ) : null}
      {title ? (
        <h2 className="mb-8 text-center text-4xl" style={{ fontFamily: "var(--t-heading)", color: "var(--t-primary)" }}>
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  );
}

/** Pita "Demo" untuk mode demo. */
export function DemoRibbon() {
  return (
    <div className="pointer-events-none fixed left-0 top-0 z-[60] overflow-hidden" style={{ width: 140, height: 140 }} aria-hidden="true">
      <div className="absolute left-[-46px] top-[26px] w-[200px] -rotate-45 bg-[#6D3FD6] py-1.5 text-center text-xs font-bold uppercase tracking-widest text-white shadow">
        Demo Bukado
      </div>
    </div>
  );
}
