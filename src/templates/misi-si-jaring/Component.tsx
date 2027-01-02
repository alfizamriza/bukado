"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { Music } from "../kebun-bunga/Music";
import { themeStyle } from "../shared/helpers";
import { DemoRibbon } from "../shared/parts";
import type { TemplateProps } from "../types";
import { missionNames, readContent, type Step } from "./content";
import type { Frame, World } from "./engine";
import { misiSiJaringSpec } from "./spec";
import { Akhir, Buka, Kotak, Kuis, Lilin, Lorong, Ucapan, Undangan, type BoxEvents } from "./stages";
import { MJ_CSS } from "./styles";
import { tunnelScroll } from "./tunnel";

const MOTION = "(prefers-reduced-motion: reduce)";
const watchMotion = (cb: () => void) => {
  const m = window.matchMedia(MOTION);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

const HALL: Step[] = ["lorong", "ucapan", "undangan", "akhir"];
const LABEL: Record<Step, string> = { buka: "Pembuka", kotak: "Kotak", kuis: "Kuis", lilin: "Lilin", lorong: "Lorong", ucapan: "Ucapan", undangan: "Undangan", akhir: "Akhir" };
const START: BoxEvents = { wrong: 0, clear: false, found: false };

export default function MisiSiJaring({ data, mode, musicUrl, giftSlug }: TemplateProps) {
  const reduced = useSyncExternalStore(
    watchMotion,
    () => window.matchMedia(MOTION).matches,
    () => false,
  );
  const [failed, setFailed] = useState(false);
  const flat = reduced || failed;
  const content = useMemo(() => readContent(data, mode), [data, mode]);
  const [wanted, setStep] = useState<Step>("buka");
  // Bagian bisa dimatikan di editor saat sedang dilihat.
  const step = content.steps.includes(wanted) ? wanted : "buka";
  const [wipe, setWipe] = useState(0);
  const [events, setEvents] = useState<BoxEvents>(START);
  const [agreed, setAgreed] = useState(false);
  const [micOn, setMicOn] = useState(false);

  const go = useCallback(
    (to: Step) => {
      if (HALL.includes(to) !== HALL.includes(step)) setWipe((n) => n + 1);
      if (to === "kotak") setEvents(START);
      if (to === "buka") setAgreed(false);
      setStep(to);
    },
    [step],
  );
  const next = useCallback(() => go(content.steps[content.steps.indexOf(step) + 1] ?? "akhir"), [content.steps, step, go]);

  /* ---------- Mesin 3D ---------- */
  const canvas = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<((f: Frame) => void) | null>(null);
  const palette = data.theme.palette;
  // Mesin dibangun ulang hanya bila gambar atau jumlah bendanya berubah.
  const recipe = JSON.stringify({ photos: content.memories.map((m) => m.src), target: content.box?.photo ?? "", candles: content.quiz?.candles ?? 5, pins: missionNames(content).length });
  const [made, setMade] = useState<{ world: World; recipe: string } | null>(null);
  const world = !flat && made?.recipe === recipe ? made.world : null;
  const firstPalette = useRef(palette);

  useEffect(() => {
    const el = canvas.current;
    if (flat || !el) return;
    let alive = true;
    let built: World | null = null;
    const fail = () => {
      if (alive) setFailed(true);
    };
    import("./engine")
      .then(async ({ World: W, LOOKS }) => {
        if (!alive) return;
        built = new W(el, {
          ...(JSON.parse(recipe) as { photos: string[]; target: string; candles: number; pins: number }),
          look: LOOKS[firstPalette.current] ?? LOOKS.merah!,
          onFrame: (f) => frameRef.current?.(f),
          onFail: fail,
          onWrong: () => setEvents((e) => ({ ...e, wrong: e.wrong + 1 })),
          onFound: () => setEvents((e) => ({ ...e, found: true })),
          onClear: () => setEvents((e) => ({ ...e, clear: true })),
        });
        await built.build();
        if (alive) setMade({ world: built, recipe });
      })
      .catch((e) => {
        console.error("[misi-si-jaring]", e);
        fail();
      });
    return () => {
      alive = false;
      built?.dispose();
    };
  }, [flat, recipe]);

  useEffect(() => {
    window.scrollTo(0, 0);
    world?.go(step, mode === "preview");
  }, [world, step, mode]);
  useEffect(() => {
    if (world) void import("./engine").then(({ LOOKS }) => world.setLook(LOOKS[palette] ?? LOOKS.merah!));
  }, [world, palette]);

  const scroll = flat ? 0 : step === "buka" ? 3.4 : step === "lorong" ? tunnelScroll(content.memories.length) : 0;
  const style = { ...themeStyle(misiSiJaringSpec, data), "--mj-bottom": mode === "demo" ? "76px" : "0px" } as CSSProperties;
  const base = { world, frameRef, next };
  return (
    <div className={`mj ${flat ? "mj-flat" : ""}`} style={style}>
      <style>{MJ_CSS}</style>
      <div style={{ height: `${(1 + scroll) * 100}lvh` }} aria-hidden="true" />
      <div className={`mj-stage ${world ? "ready" : ""} ${step === "kotak" ? "grab" : ""} ${HALL.includes(step) ? "hall" : ""}`}>
        {flat ? null : <canvas key={recipe} ref={canvas} role="img" aria-label={`Kota komik untuk ${content.to}`} />}
      </div>

      {step === "buka" ? <Buka {...base} content={content} loading={!flat && !world} /> : null}
      {step === "kotak" && content.box ? <Kotak {...base} box={content.box} events={events} /> : null}
      {step === "kuis" && content.quiz ? <Kuis {...base} quiz={content.quiz} /> : null}
      {step === "lilin" && content.quiz ? <Lilin key={content.quiz.candles} {...base} total={content.quiz.candles} onMic={setMicOn} last={!content.memories.length} /> : null}
      {step === "lorong" ? <Lorong {...base} content={content} /> : null}
      {step === "ucapan" ? <Ucapan content={content} next={next} /> : null}
      {step === "undangan" && content.dinner ? (
        <Undangan
          dinner={content.dinner}
          to={content.to}
          mode={mode}
          giftSlug={giftSlug}
          onDone={(yes) => {
            setAgreed(yes);
            next();
          }}
        />
      ) : null}
      {step === "akhir" ? <Akhir content={content} agreed={agreed} again={() => go("buka")} /> : null}

      {wipe ? <div key={wipe} className="mj-wipe" aria-hidden="true" /> : null}
      {mode === "demo" ? <DemoRibbon /> : null}
      {mode === "preview" ? (
        <nav className="mj-pick" aria-label="Pilih bagian">
          {content.steps.map((s) => (
            <button key={s} type="button" aria-pressed={s === step} onClick={() => go(s)}>
              {LABEL[s]}
            </button>
          ))}
        </nav>
      ) : (
        <Music src={musicUrl} spotify={data.theme.spotify} auto hold={micOn} />
      )}
    </div>
  );
}
