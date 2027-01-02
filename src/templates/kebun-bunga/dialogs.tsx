"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { readVoice, voicePeaks } from "@/lib/audio/wav";
import { spotifyEntityEmbedUrl } from "@/lib/spotify";
import { BLOOM_INFO } from "./bouquet";
import type { Content, PhotoItem } from "./content";
import { createPetalVortex } from "./petalVortex";

/** Kotak isi yang dibuka dari benda di taman. Esc, tombol ×, dan ketukan di luar menutupnya. */
export function Sheet({ title, kind, onClose, children }: { title: string; kind: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`kb-sheet kb-sheet-${kind}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kb-card">
        <header>
          <h2>{title}</h2>
          <button type="button" className="kb-x" onClick={onClose} aria-label="Tutup">
            ×
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

/* ---------- Surat ---------- */

/** Huruf muncul satu per satu mengikuti pena. `still` = langsung tampil semua. */
export function LetterBody({ letter, still }: { letter: NonNullable<Content["letter"]>; still: boolean }) {
  const paper = useRef<HTMLDivElement>(null);
  const pen = useRef<HTMLSpanElement>(null);
  const finish = useRef<() => void>(() => undefined);
  const [done, setDone] = useState(still);
  const text = letter.sign ? `${letter.text}\n\n${letter.sign}` : letter.text;
  // Kata dibungkus supaya baris tidak patah di tengah kata.
  const words = useMemo(() => text.split(/(\s+)/).filter(Boolean), [text]);

  useEffect(() => {
    const box = paper.current;
    const nib = pen.current;
    if (still || !box || !nib) return;
    const chars = [...box.querySelectorAll<HTMLElement>("[data-c]")];
    let i = 0;
    let raf = 0;
    let last = performance.now();
    let wait = 500;
    let follow = true;
    const free = () => {
      follow = false;
    };
    const end = () => {
      cancelAnimationFrame(raf);
      chars.forEach((c) => c.classList.add("on"));
      setDone(true);
    };
    const tick = (now: number) => {
      wait -= Math.min(100, now - last);
      last = now;
      while (wait <= 0 && i < chars.length) {
        const c = chars[i++]!;
        c.classList.add("on");
        const ch = c.textContent ?? "";
        wait += /[.!?]/.test(ch) ? 260 : /[,;:]/.test(ch) ? 130 : 30;
        nib.style.transform = `translate(${c.offsetLeft + c.offsetWidth}px, ${c.offsetTop + c.offsetHeight * 0.62}px)`;
        if (follow) {
          const low = c.offsetTop + c.offsetHeight * 2.5 - box.clientHeight;
          if (low > box.scrollTop) box.scrollTop = low;
        }
      }
      if (i >= chars.length) return end();
      raf = requestAnimationFrame(tick);
    };
    finish.current = end;
    box.addEventListener("wheel", free, { passive: true });
    box.addEventListener("touchmove", free, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      box.removeEventListener("wheel", free);
      box.removeEventListener("touchmove", free);
    };
  }, [still, words]);

  return (
    <>
      <div ref={paper} className={`kb-paper ${done ? "done" : ""}`} tabIndex={0} role="document" aria-label="Isi surat">
        <p className="sr-only">{text}</p>
        <p aria-hidden="true" className="kb-ink">
          {words.map((w, i) =>
            /^\s+$/.test(w) ? (
              w
            ) : (
              <span key={i} className="kb-word">
                {[...w].map((c, j) => (
                  <span key={j} data-c>
                    {c}
                  </span>
                ))}
              </span>
            ),
          )}
        </p>
        <span ref={pen} className="kb-pen" aria-hidden="true">
          <svg viewBox="0 0 64 64" width="46" height="46">
            <path d="M3 61 9 43 47 5q5-4 10 1t1 10L21 54Z" fill="#9b2c4e" />
            <path d="M3 61 9 43l12 11Z" fill="#f2c879" />
            <path d="M3 61l8-9" stroke="#43222f" strokeWidth="2" />
            <path d="M15 41 48 9" stroke="#fff" strokeOpacity=".45" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </span>
      </div>
      {!done ? (
        <button type="button" className="kb-link" onClick={() => finish.current()}>
          Tampilkan semua
        </button>
      ) : null}
    </>
  );
}

/* ---------- Buket ---------- */

export function BouquetBody({ bouquet, image }: { bouquet: NonNullable<Content["bouquet"]>; image: string | null }) {
  return (
    <div className="kb-bouquet">
      {/* eslint-disable-next-line @next/next/no-img-element -- gambar dirangkai di browser */}
      {image ? <img src={image} alt={`Buket berisi ${bouquet.stems.map((s) => `${s.count} ${BLOOM_INFO[s.bloom].name}`).join(", ")}`} /> : <div className="kb-wait">Merangkai bunga…</div>}
      <div>
        {bouquet.note ? <p className="kb-note">{bouquet.note}</p> : null}
        <ul>
          {bouquet.stems.map((s) => (
            <li key={s.bloom}>
              <b>
                {s.count} {BLOOM_INFO[s.bloom].name}
              </b>
              <span>{BLOOM_INFO[s.bloom].meaning}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ---------- Foto ---------- */

function Polaroid({ item }: { item: PhotoItem }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- foto milik pembuat, sudah dikompres saat unggah */}
      <img src={item.src} alt={item.caption || "Foto kenangan"} draggable={false} decoding="async" />
      <span>{item.caption}</span>
    </>
  );
}

/** Foto-foto berputar mengelilingi taman; di belakangnya pusaran kelopak. */
export function PhotoRing({ title, items, phrase, onClose }: { title: string; items: PhotoItem[]; phrase: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const vortex = useRef<ReturnType<typeof createPetalVortex> | null>(null);
  const spin = useRef({ angle: 0, speed: -0.16, drag: false, x: 0, moved: 0, goal: null as number | null });
  const [zoom, setZoom] = useState<number | null>(null);
  const zoomed = useRef(false);

  // Cincin tetap penuh walau fotonya sedikit.
  const cards = useMemo(() => {
    const times = Math.ceil(8 / items.length);
    return Array.from({ length: items.length * Math.max(1, times) }, (_, i) => i % items.length);
  }, [items.length]);
  const slice = (Math.PI * 2) / cards.length;

  useEffect(() => {
    zoomed.current = zoom !== null;
  }, [zoom]);

  useEffect(() => {
    const d = dialog.current;
    const el = canvas.current;
    if (!d || !el) return;
    if (!d.open) d.showModal();
    const v = createPetalVortex(el, phrase, getComputedStyle(d).fontFamily);
    vortex.current = v;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = spin.current;
      if (s.goal !== null) {
        s.angle += (s.goal - s.angle) * (1 - Math.exp(-dt * 7));
        if (Math.abs(s.goal - s.angle) < 0.002) s.goal = null;
      } else if (!s.drag && !zoomed.current) {
        s.speed += (-0.16 - s.speed) * (1 - Math.exp(-dt * 1.2));
        s.angle += s.speed * dt;
      }
      if (ring.current) ring.current.style.setProperty("--a", `${s.angle}rad`);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      v.dispose();
      d.close();
    };
  }, [phrase]);

  const turn = (by: 1 | -1) => {
    const s = spin.current;
    s.goal = (Math.round((s.goal ?? s.angle) / slice) - by) * slice;
    s.speed = 0;
  };

  return (
    <dialog
      ref={dialog}
      className="kb-ring"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (zoom !== null) setZoom(null);
        else onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") turn(1);
        if (e.key === "ArrowLeft") turn(-1);
      }}
      onPointerDown={(e) => {
        if (zoom !== null) return;
        Object.assign(spin.current, { drag: true, x: e.clientX, moved: 0, goal: null });
      }}
      onPointerMove={(e) => {
        const s = spin.current;
        if (!s.drag) return;
        const dx = e.clientX - s.x;
        s.x = e.clientX;
        s.moved += Math.abs(dx);
        s.angle += dx * 0.0052;
        s.speed = s.speed * 0.6 + dx * 0.0052 * 60 * 0.4;
      }}
      onPointerUp={() => {
        spin.current.drag = false;
      }}
      onPointerCancel={() => {
        spin.current.drag = false;
      }}
      onClick={(e) => {
        if ((e.target as Element).closest("button") || spin.current.moved > 8) return;
        vortex.current?.suck(e.clientX, e.clientY);
      }}
    >
      <canvas ref={canvas} aria-hidden="true" />
      <header>
        <h2>{title}</h2>
        <button type="button" className="kb-x" onClick={onClose} aria-label="Tutup foto">
          ×
        </button>
      </header>
      <div className="kb-orbit">
        <div ref={ring} className="kb-orbit-in" style={{ "--n": cards.length } as CSSProperties}>
          {cards.map((p, i) => (
            <button
              key={i}
              type="button"
              className="kb-pola"
              style={{ "--i": i } as CSSProperties}
              // Salinan foto tidak perlu dibaca dua kali oleh pembaca layar.
              tabIndex={i < items.length ? 0 : -1}
              aria-hidden={i < items.length ? undefined : true}
              onClick={() => {
                if (spin.current.moved <= 8) setZoom(p);
              }}
            >
              <Polaroid item={items[p]!} />
            </button>
          ))}
        </div>
      </div>
      <div className="kb-turn">
        <button type="button" onClick={() => turn(-1)} aria-label="Foto sebelumnya">
          ‹
        </button>
        <span>geser untuk memutar</span>
        <button type="button" onClick={() => turn(1)} aria-label="Foto berikutnya">
          ›
        </button>
      </div>
      {zoom !== null ? (
        <button type="button" className="kb-zoom" onClick={() => setZoom(null)} aria-label="Kecilkan foto" autoFocus>
          <span className="kb-pola">
            <Polaroid item={items[zoom]!} />
          </span>
        </button>
      ) : null}
    </dialog>
  );
}

/** Foto tanpa gerak: daftar yang digeser ke samping. */
export function PhotoStrip({ items }: { items: PhotoItem[] }) {
  return (
    <ul className="kb-strip" tabIndex={0} aria-label="Daftar foto">
      {items.map((p, i) => (
        <li key={i} className="kb-pola">
          <Polaroid item={p} />
        </li>
      ))}
    </ul>
  );
}

/* ---------- Rekaman suara ---------- */

const BARS = 46;
const FLAT = Array.from({ length: BARS }, (_, i) => 0.35 + 0.3 * Math.abs(Math.sin(i * 1.7)));
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function VoiceBody({ voice, from, onPlaying }: { voice: NonNullable<Content["voice"]>; from: string; onPlaying: (on: boolean) => void }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [peaks, setPeaks] = useState<number[]>(FLAT);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const ctl = new AbortController();
    fetch(voice.src, { signal: ctl.signal })
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => {
        const v = readVoice(new Uint8Array(b));
        if (!v) return;
        setPeaks(voicePeaks(v.pcm, BARS));
        setLength(v.seconds);
      })
      .catch(() => undefined); // gelombang hiasan dipakai bila file tidak bisa dibaca
    return () => ctl.abort();
  }, [voice.src]);

  useEffect(() => () => onPlaying(false), [onPlaying]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      setTime(audio.current?.currentTime ?? 0);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const change = (on: boolean) => {
    setPlaying(on);
    onPlaying(on);
  };
  const at = length ? time / length : 0;
  return (
    <>
      <audio
        ref={audio}
        src={voice.src}
        preload="metadata"
        onPlay={() => change(true)}
        onPause={() => change(false)}
        onEnded={() => {
          change(false);
          setTime(0);
        }}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) setLength(e.currentTarget.duration);
        }}
        onError={() => setFailed(true)}
      />
      <div className="kb-voice">
        <button
          type="button"
          aria-label={playing ? "Jeda rekaman" : "Putar rekaman"}
          disabled={failed}
          onClick={() => {
            const a = audio.current;
            if (!a) return;
            if (a.paused) a.play().catch(() => setFailed(true));
            else a.pause();
          }}
        >
          {playing ? "❚❚" : "▶"}
        </button>
        <div className="kb-wave">
          <div aria-hidden="true">
            {peaks.map((p, i) => (
              <i key={i} className={i / BARS < at ? "on" : ""} style={{ height: `${14 + p * 86}%` }} />
            ))}
          </div>
          <input
            type="range"
            min={0}
            max={length || 1}
            step={0.1}
            value={Math.min(time, length || 1)}
            aria-label="Posisi rekaman"
            aria-valuetext={clock(time)}
            onChange={(e) => {
              const t = Number(e.target.value);
              setTime(t);
              if (audio.current) audio.current.currentTime = t;
            }}
          />
        </div>
        <span className="tabular-nums">{clock(playing || time ? time : length)}</span>
      </div>
      {failed ? <p className="kb-note">Rekaman tidak bisa diputar di browser ini.</p> : voice.note ? <p className="kb-note">{voice.note}</p> : null}
      {from ? <p className="kb-sign">{from}</p> : null}
    </>
  );
}

/* ---------- Playlist ---------- */

export function PlaylistBody({ playlist }: { playlist: NonNullable<Content["playlist"]> }) {
  const [now, setNow] = useState(playlist.entity);
  return (
    <>
      {playlist.note ? <p className="kb-note">{playlist.note}</p> : null}
      {now ? (
        <iframe
          key={`${now.kind}-${now.id}`}
          src={spotifyEntityEmbedUrl(now)}
          title="Pemutar Spotify"
          height={now.kind === "track" ? 152 : 352}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
        />
      ) : null}
      {playlist.songs.length ? (
        <ol className="kb-songs">
          {playlist.songs.map((s, i) => {
            const row = (
              <>
                <b>{s.title}</b>
                <span>{s.artist}</span>
              </>
            );
            const entity = s.entity;
            return (
              <li key={i}>
                {entity ? (
                  <button type="button" aria-pressed={now?.id === entity.id} onClick={() => setNow(entity)}>
                    {row}
                    <em aria-hidden="true">▶</em>
                  </button>
                ) : (
                  <div>{row}</div>
                )}
              </li>
            );
          })}
        </ol>
      ) : null}
    </>
  );
}
