"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { DemoRibbon } from "../shared/parts";
import { themeStyle } from "../shared/helpers";
import type { TemplateProps } from "../types";
import { asset, loadBouquetArt, loadImage } from "./assets";
import { drawBouquet, type Stem } from "./bouquet";
import { readContent, stopTitle, type Content } from "./content";
import { BouquetBody, LetterBody, PhotoRing, PhotoStrip, PlaylistBody, Sheet, VoiceBody } from "./dialogs";
import type { Frame, Garden } from "./engine";
import { buildTimeline, type StopKind } from "./layout";
import { Music } from "./Music";
import { Simple } from "./Simple";
import { kebunBungaSpec } from "./spec";
import { KB_CSS } from "./styles";

const MOTION = "(prefers-reduced-motion: reduce)";
const watchMotion = (cb: () => void) => {
  const m = window.matchMedia(MOTION);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** Buket dirangkai di browser; hasilnya dipakai di taman dan di kartu buket. */
function useBouquet(stems: Stem[] | undefined, ribbon: string) {
  const [made, setMade] = useState<{ canvas: HTMLCanvasElement; url: string } | null>(null);
  const key = stems ? JSON.stringify(stems) : "";
  useEffect(() => {
    if (!key) return;
    let alive = true;
    loadBouquetArt()
      .then((art) => {
        if (!alive) return;
        const canvas = drawBouquet(art, JSON.parse(key) as Stem[], ribbon);
        setMade({ canvas, url: canvas.toDataURL("image/webp", 0.9) });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [key, ribbon]);
  return made;
}

async function drawPolaroid(src: string): Promise<HTMLCanvasElement> {
  const [photo, flower] = await Promise.all([loadImage(src).catch(() => null), loadImage(asset("bunga-kosmos"))]);
  const c = document.createElement("canvas");
  c.width = 600;
  c.height = 720;
  const g = c.getContext("2d")!;
  g.shadowColor = "rgba(80, 40, 60, 0.35)";
  g.shadowBlur = 14;
  g.shadowOffsetY = 5;
  g.fillStyle = "#fffdf8";
  g.fillRect(20, 40, 540, 650);
  g.shadowColor = "transparent";
  g.fillStyle = "#e9c9cf";
  g.fillRect(50, 70, 480, 510);
  if (photo) {
    const k = Math.max(480 / photo.naturalWidth, 510 / photo.naturalHeight);
    const w = 480 / k;
    const h = 510 / k;
    g.drawImage(photo, (photo.naturalWidth - w) / 2, (photo.naturalHeight - h) * 0.35, w, h, 50, 70, 480, 510);
  }
  g.drawImage(flower, 455, 0, 140, 140);
  return c;
}

export default function KebunBunga({ data, mode, musicUrl }: TemplateProps) {
  const reduced = useSyncExternalStore(
    watchMotion,
    () => window.matchMedia(MOTION).matches,
    () => false,
  );
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<StopKind | null>(null);
  const [voiceOn, setVoiceOn] = useState(false);
  const content = useMemo(() => readContent(data, mode), [data, mode]);
  const bouquet = useBouquet(content.bouquet?.stems, content.bouquet?.ribbon ?? "");
  const still = reduced || failed;
  const fail = useCallback(() => setFailed(true), []);
  // Diisi Journey: melanjutkan perjalanan setelah kotak isi ditutup.
  const onwardRef = useRef<((from: StopKind) => void) | null>(null);

  const close = useCallback(() => {
    setOpen(null);
    if (open) onwardRef.current?.(open);
  }, [open]);

  // Halaman di belakang tidak ikut bergulir selama kotak isi terbuka.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, [open]);

  const style = { ...themeStyle(kebunBungaSpec, data), "--kb-bottom": mode === "demo" ? "76px" : "0px" } as CSSProperties;
  const { letter, photos, voice, playlist } = content;
  return (
    <div className="kb" style={style}>
      <style>{KB_CSS}</style>
      {still ? (
        <Simple content={content} bouquet={bouquet?.url ?? null} onOpen={setOpen} />
      ) : (
        <Journey content={content} palette={data.theme.palette} bouquet={bouquet?.canvas ?? null} blocked={open !== null} onOpen={setOpen} onFail={fail} onwardRef={onwardRef} />
      )}
      {mode === "demo" ? <DemoRibbon /> : null}
      <Music src={musicUrl} spotify={data.theme.spotify} auto={mode !== "preview"} hold={voiceOn || open === "playlist"} />

      {open === "surat" && letter ? (
        <Sheet kind="surat" title={letter.title} onClose={close}>
          <LetterBody letter={letter} still={reduced} />
        </Sheet>
      ) : null}
      {open === "buket" && content.bouquet ? (
        <Sheet kind="buket" title={content.bouquet.title} onClose={close}>
          <BouquetBody bouquet={content.bouquet} image={bouquet?.url ?? null} />
        </Sheet>
      ) : null}
      {open === "foto" && photos ? (
        reduced ? (
          <Sheet kind="foto" title={photos.title} onClose={close}>
            <PhotoStrip items={photos.items} />
          </Sheet>
        ) : (
          <PhotoRing title={photos.title} items={photos.items} phrase={[content.to, content.from].filter(Boolean).join(" & ")} onClose={close} />
        )
      ) : null}
      {open === "suara" && voice ? (
        <Sheet kind="suara" title={voice.title} onClose={close}>
          <VoiceBody voice={voice} from={content.from} onPlaying={setVoiceOn} />
        </Sheet>
      ) : null}
      {open === "playlist" && playlist ? (
        <Sheet kind="playlist" title={playlist.title} onClose={close}>
          <PlaylistBody playlist={playlist} />
        </Sheet>
      ) : null}
    </div>
  );
}

const ACTION: Record<StopKind, string> = {
  surat: "ketuk untuk membaca",
  buket: "ketuk untuk melihat",
  foto: "ketuk untuk membuka",
  suara: "ketuk untuk mendengar",
  playlist: "ketuk untuk memutar",
};

function Journey({
  content,
  palette,
  bouquet,
  blocked,
  onOpen,
  onFail,
  onwardRef,
}: {
  content: Content;
  palette: string;
  bouquet: HTMLCanvasElement | null;
  blocked: boolean;
  onOpen: (k: StopKind) => void;
  onFail: () => void;
  onwardRef: React.RefObject<((from: StopKind) => void) | null>;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const finale = useRef<HTMLDivElement>(null);
  const spots = useRef(new Map<StopKind, HTMLButtonElement>());
  const dots = useRef<HTMLElement>(null);
  const [garden, setGarden] = useState<Garden | null>(null);
  const stopKey = content.stops.join();
  const stops = useMemo(() => (stopKey ? (stopKey.split(",") as StopKind[]) : []), [stopKey]);
  const timeline = useMemo(() => buildTimeline(stops), [stops]);
  const first = useRef({ stops, palette });

  /* ---------- Gulir otomatis (bisa dihentikan kapan saja) ---------- */
  const gliding = useRef(0);
  const glide = useCallback((u: number, seconds: number) => {
    const el = canvas.current;
    if (!el) return;
    const from = window.scrollY;
    const to = u * el.clientHeight;
    const t0 = performance.now();
    cancelAnimationFrame(gliding.current);
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / (seconds * 1000));
      window.scrollTo(0, from + (to - from) * (t * t * (3 - 2 * t)));
      gliding.current = t < 1 ? requestAnimationFrame(step) : 0;
    };
    gliding.current = requestAnimationFrame(step);
  }, []);
  useEffect(() => {
    const stop = () => {
      cancelAnimationFrame(gliding.current);
      gliding.current = 0;
    };
    const names = ["wheel", "touchstart", "keydown"] as const;
    names.forEach((n) => window.addEventListener(n, stop, { passive: true }));
    return () => {
      stop();
      names.forEach((n) => window.removeEventListener(n, stop));
    };
  }, []);

  const goNext = useCallback(
    (from: StopKind | null) => {
      const i = from ? timeline.stops.findIndex((s) => s.kind === from) : -1;
      const next = timeline.stops[i + 1];
      glide(next ? next.u : timeline.endAt, next ? (from ? 4 : 6.5) : 11);
    },
    [timeline, glide],
  );
  useEffect(() => {
    onwardRef.current = goNext;
    return () => {
      onwardRef.current = null;
    };
  }, [goNext, onwardRef]);

  /* ---------- Mesin 3D ---------- */
  const draw = useCallback((f: Frame) => {
    const intro = Math.max(0, 1 - f.u / 0.55);
    if (cover.current) {
      cover.current.style.opacity = String(intro);
      cover.current.style.visibility = intro > 0 ? "visible" : "hidden";
    }
    let here: StopKind | "" = "";
    for (const s of f.spots) {
      const el = spots.current.get(s.kind);
      if (!el) continue;
      el.style.visibility = s.near > 0.02 ? "visible" : "hidden";
      if (s.near <= 0.02) continue;
      if (s.near > 0.5) here = s.kind;
      el.style.opacity = String(s.near);
      el.style.width = `${s.w}px`;
      el.style.height = `${s.h}px`;
      el.style.transform = `translate(${s.x - s.w / 2}px, ${s.y - s.h / 2}px)`;
    }
    dots.current?.querySelectorAll<HTMLElement>("[data-stop]").forEach((d) => d.toggleAttribute("data-on", d.dataset.stop === here));
    if (finale.current) {
      const shown = f.form > 0.93;
      if (finale.current.classList.contains("on") !== shown) {
        finale.current.classList.toggle("on", shown);
        finale.current.inert = !shown;
      }
    }
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let alive = true;
    let made: Garden | null = null;
    import("./engine")
      .then(async ({ Garden: G, SKIES }) => {
        if (!alive) return;
        made = new G(el, { stops: first.current.stops, sky: SKIES[first.current.palette] ?? SKIES.senja!, onFrame: draw, onFail });
        await made.build();
        if (alive) setGarden(made);
      })
      .catch(() => {
        if (alive) onFail();
      });
    return () => {
      alive = false;
      made?.dispose();
    };
  }, [draw, onFail]);

  useEffect(() => garden?.setStops(stops), [garden, stops]);
  useEffect(() => {
    if (garden) void import("./engine").then(({ SKIES }) => garden.setSky(SKIES[palette] ?? SKIES.senja!));
  }, [garden, palette]);
  useEffect(() => {
    if (garden && bouquet) garden.setBouquet(bouquet);
  }, [garden, bouquet]);
  const cover1 = content.photos?.items[0]?.src ?? "";
  useEffect(() => {
    if (!garden || !cover1) return;
    let alive = true;
    drawPolaroid(cover1)
      .then((c) => alive && garden.setPolaroid(c))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [garden, cover1]);
  const last = content.ending.photo;
  useEffect(() => {
    if (!garden) return;
    let alive = true;
    (last ? loadImage(last).catch(() => null) : Promise.resolve(null)).then((img) => {
      if (alive) garden.setPortrait(img);
    });
    return () => {
      alive = false;
    };
  }, [garden, last]);

  const point = (e: React.PointerEvent, on: boolean) => {
    const el = canvas.current;
    if (el) garden?.pointer((e.clientX / el.clientWidth) * 2 - 1, 1 - (e.clientY / el.clientHeight) * 2, on);
  };

  return (
    <>
      <div className="kb-track" style={{ height: `calc(${timeline.endAt.toFixed(2)} * 100lvh + 100lvh)` }} aria-hidden="true" />
      <div
        ref={stage}
        className={`kb-stage ${garden ? "ready" : ""}`}
        onPointerMove={(e) => point(e, true)}
        onPointerDown={(e) => point(e, true)}
        onPointerLeave={(e) => point(e, false)}
        onPointerUp={(e) => {
          if (e.pointerType !== "mouse") point(e, false);
        }}
        onPointerCancel={(e) => point(e, false)}
        onClick={(e) => {
          const el = canvas.current;
          if (el && !(e.target as Element).closest("button")) garden?.suck((e.clientX / el.clientWidth) * 2 - 1, 1 - (e.clientY / el.clientHeight) * 2);
        }}
      >
        <canvas ref={canvas} role="img" aria-label={`Taman bunga berbentuk hati untuk ${content.to}`} />
        <div className="kb-frame" aria-hidden="true" />

        <div ref={cover} className="kb-cover">
          <div>
            <h1>untuk {content.to}</h1>
            {content.line ? <p>{content.line}</p> : null}
            <button type="button" className="kb-go" disabled={!garden} onClick={() => goNext(null)}>
              {garden ? "Masuk ke kebun" : "Kebun sedang mekar…"}
            </button>
            <small>atau gulir perlahan</small>
          </div>
        </div>

        {timeline.stops.map((s) => (
          <button
            key={s.kind}
            ref={(el) => {
              if (el) spots.current.set(s.kind, el);
              else spots.current.delete(s.kind);
            }}
            type="button"
            className="kb-spot"
            onClick={() => onOpen(s.kind)}
            tabIndex={blocked ? -1 : 0}
          >
            <span>
              <b>{stopTitle(content, s.kind)}</b>
              <small>{ACTION[s.kind]}</small>
            </span>
          </button>
        ))}

        <nav ref={dots} className="kb-dots" aria-label="Perjalanan di kebun">
          {timeline.stops.map((s) => (
            <button key={s.kind} type="button" data-stop={s.kind} aria-label={`Menuju ${stopTitle(content, s.kind)}`} onClick={() => glide(s.u, 3)} />
          ))}
          <button type="button" aria-label="Menuju akhir perjalanan" onClick={() => glide(timeline.endAt, 7)} />
        </nav>

        <div ref={finale} className="kb-finale" inert>
          <p>{content.ending.text}</p>
          {content.from ? <span>— {content.from}</span> : null}
          <button type="button" className="kb-link" onClick={() => glide(0, 5)}>
            Ulangi dari awal
          </button>
        </div>
      </div>
    </>
  );
}
