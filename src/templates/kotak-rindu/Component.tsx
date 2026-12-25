"use client";

import { useMemo, useRef, useState } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { list, section, str, themeStyle } from "../shared/helpers";
import { Block, Confetti, Countdown, DemoRibbon, MusicButton, Photo, Typewriter } from "../shared/parts";
import type { TemplateProps } from "../types";
import { kotakRinduSpec } from "./spec";

type Foto = { gambar: string; keterangan: string };

const FLOWERS = [
  { id: "mawar", label: "Mawar", petal: "#E8436E", center: "#8E1C3D" },
  { id: "tulip", label: "Tulip", petal: "#FF9DBB", center: "#D9467A" },
  { id: "matahari", label: "Bunga matahari", petal: "#FFC53D", center: "#7A4A12" },
  { id: "lavender", label: "Lavender", petal: "#A78BFA", center: "#5B3FB8" },
  { id: "aster", label: "Aster putih", petal: "#FFFFFF", center: "#F2B705" },
] as const;

function Flower({ petal, center, size = 44 }: { petal: string; center: string; size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <ellipse key={i} cx="20" cy="9" rx="6" ry="9" fill={petal} stroke="rgba(0,0,0,.25)" strokeWidth="1" transform={`rotate(${i * 60} 20 20)`} />
      ))}
      <circle cx="20" cy="20" r="6" fill={center} />
    </svg>
  );
}

/** Kado tertutup yang terbuka saat diketuk. */
function GiftBox({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 200 200" className="w-52 overflow-visible" aria-hidden="true">
      <g className={open ? "kr-lid-open" : "kr-wiggle"} style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}>
        <path d="M100 70 C80 40 50 46 58 64 C62 72 82 74 100 70Z M100 70 C120 40 150 46 142 64 C138 72 118 74 100 70Z" fill="var(--t-accent)" stroke="var(--t-text)" strokeWidth="5" strokeLinejoin="round" />
        <rect x="28" y="70" width="144" height="34" rx="8" fill="var(--t-primary)" stroke="var(--t-text)" strokeWidth="5" />
        <rect x="88" y="70" width="24" height="34" fill="var(--t-accent)" stroke="var(--t-text)" strokeWidth="5" />
      </g>
      <rect x="40" y="104" width="120" height="84" rx="8" fill="var(--t-primary)" stroke="var(--t-text)" strokeWidth="5" />
      <rect x="88" y="104" width="24" height="84" fill="var(--t-accent)" stroke="var(--t-text)" strokeWidth="5" />
      <style>{`
        .kr-wiggle{animation:kr-wiggle 2.2s ease-in-out infinite}
        .kr-lid-open{animation:kr-open .7s cubic-bezier(.34,1.56,.64,1) forwards}
        @keyframes kr-wiggle{0%,80%,100%{transform:rotate(0)}85%{transform:rotate(-6deg)}90%{transform:rotate(5deg)}95%{transform:rotate(-3deg)}}
        @keyframes kr-open{to{transform:translateY(-80px) rotate(-24deg);opacity:.0}}
      `}</style>
    </svg>
  );
}

function Bouquet({ ajakan, pesan }: { ajakan: string; pesan: string }) {
  const [picked, setPicked] = useState<number[]>([]);
  const done = picked.length >= 3;
  return (
    <div className="grid justify-items-center gap-5 text-center">
      <p style={{ color: "var(--t-muted)" }}>{ajakan}</p>
      <div className="relative h-56 w-56">
        <svg viewBox="0 0 200 200" className="absolute inset-0" aria-hidden="true">
          <path d="M60 110 L100 196 L140 110 Z" fill="color-mix(in srgb, var(--t-accent) 60%, white)" stroke="var(--t-text)" strokeWidth="4" strokeLinejoin="round" />
          <path d="M84 160 l16 10 l16 -10" fill="none" stroke="var(--t-primary)" strokeWidth="6" strokeLinecap="round" />
        </svg>
        {picked.map((f, i) => {
          const pos = [
            [92, 104],
            [132, 100],
            [112, 84],
            [76, 86],
            [148, 82],
          ][i]!;
          const fl = FLOWERS[f]!;
          return (
            <span key={i} className="kr-pop absolute" style={{ left: pos[0] - 22, top: pos[1] - 22 }}>
              <Flower petal={fl.petal} center={fl.center} />
            </span>
          );
        })}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {FLOWERS.map((f, i) => (
          <button
            key={f.id}
            type="button"
            disabled={picked.length >= 5}
            onClick={() => setPicked((p) => [...p, i])}
            className="grid justify-items-center rounded-2xl p-2 text-xs transition hover:-translate-y-1 disabled:opacity-40"
            style={{ background: "var(--t-surface)" }}
            aria-label={`Tambah ${f.label}`}
          >
            <Flower petal={f.petal} center={f.center} size={36} />
            {f.label}
          </button>
        ))}
      </div>
      {picked.length ? (
        <button type="button" onClick={() => setPicked([])} className="text-sm underline" style={{ color: "var(--t-muted)" }}>
          Ulangi
        </button>
      ) : null}
      <p aria-live="polite" className="min-h-7 text-lg font-semibold" style={{ color: "var(--t-primary)" }}>
        {done ? pesan || "Buket ini untukmu 💐" : ""}
      </p>
      <style>{`.kr-pop{animation:kr-pop .45s cubic-bezier(.34,1.56,.64,1)}@keyframes kr-pop{from{transform:scale(0) rotate(-40deg)}}`}</style>
    </div>
  );
}

function Question({ tanya, ya, tidak, jawaban, onYes }: { tanya: string; ya: string; tidak: string; jawaban: string; onYes: () => void }) {
  const [answered, setAnswered] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const area = useRef<HTMLDivElement | null>(null);
  const flee = () => {
    const w = area.current?.clientWidth ?? 300;
    setOffset({ x: (Math.random() - 0.5) * (w - 80), y: (Math.random() - 0.5) * 120 });
  };
  if (answered) {
    return (
      <p className="text-center text-2xl font-semibold" style={{ fontFamily: "var(--t-heading)", color: "var(--t-primary)" }} aria-live="polite">
        {jawaban || "Yeay! 💕"}
      </p>
    );
  }
  return (
    <div ref={area} className="relative grid justify-items-center gap-6 py-6 text-center">
      <p className="text-3xl" style={{ fontFamily: "var(--t-heading)", color: "var(--t-primary)" }}>{tanya}</p>
      <div className="flex min-h-32 items-center gap-4">
        <button
          type="button"
          onClick={() => {
            setAnswered(true);
            onYes();
          }}
          className="rounded-full px-8 py-3 text-lg font-bold shadow-[0_5px_0_rgba(0,0,0,.18)] transition hover:scale-105"
          style={{ background: "var(--t-primary)", color: "var(--t-surface)" }}
        >
          {ya || "Ya"}
        </button>
        <button
          type="button"
          onMouseEnter={flee}
          onFocus={flee}
          onClick={flee}
          className="rounded-full px-6 py-3 font-semibold transition-transform duration-300"
          style={{ background: "var(--t-surface)", transform: `translate(${offset.x}px, ${offset.y}px)` }}
        >
          {tidak || "Tidak"}
        </button>
      </div>
    </div>
  );
}

export default function KotakRindu({ data, mode, musicUrl }: TemplateProps) {
  const sampul = section<Record<string, unknown>>(data, "sampul") ?? { visible: true };
  const surat = section(data, "surat");
  const galeri = section(data, "galeri");
  const buket = section(data, "buket");
  const pertanyaan = section(data, "pertanyaan");
  const hitung = section(data, "hitungMundur");
  const penutup = section(data, "penutup");

  const [opened, setOpened] = useState(mode === "preview");
  const [fire, setFire] = useState(0);
  const paletteId = data.theme.palette;
  const colors = useMemo(() => {
    const p = kotakRinduSpec.theme.palettes.find((x) => x.id === paletteId) ?? kotakRinduSpec.theme.palettes[0]!;
    return [p.colors.primary, p.colors.accent, "#ffffff", "#FFD27A"];
  }, [paletteId]);
  const heading = { fontFamily: "var(--t-heading)", color: "var(--t-primary)" };
  const untuk = str(sampul.untuk) || "Kamu";

  return (
    <div style={themeStyle(kotakRinduSpec, data)} className="relative min-h-screen overflow-x-hidden">
      {mode === "demo" ? <DemoRibbon /> : null}
      <Confetti fire={fire} colors={colors} />

      <header className="relative flex min-h-[100svh] flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.35em]" style={{ color: "var(--t-muted)" }}>Untuk {untuk}</p>
        <h1 className="max-w-md text-4xl" style={heading}>{str(sampul.ajakan) || "Ada sesuatu untukmu…"}</h1>
        <button
          type="button"
          onClick={() => {
            if (opened) return;
            setOpened(true);
            setFire((f) => f + 1);
            setTimeout(() => document.getElementById("kr-isi")?.scrollIntoView({ behavior: "smooth" }), 700);
          }}
          aria-label={opened ? "Kado sudah dibuka" : "Buka kado"}
          className="mt-4 rounded-3xl p-2 transition hover:scale-105"
        >
          <GiftBox open={opened} />
        </button>
        {str(sampul.dari) ? <p style={{ color: "var(--t-muted)" }}>dari {str(sampul.dari)}</p> : null}
        {opened ? <p className="animate-bounce text-sm" style={{ color: "var(--t-muted)" }}>Gulir ke bawah ↓</p> : null}
      </header>

      {opened ? (
        <main id="kr-isi">
          {surat ? (
            <Block>
              <Reveal variant="up" className="relative rounded-[1.75rem] p-7 shadow-xl" style={{ background: "var(--t-surface)" }}>
                <span className="absolute -top-5 left-1/2 grid h-10 w-10 -translate-x-1/2 place-items-center rounded-full text-lg text-white" style={{ background: "var(--t-primary)" }} aria-hidden="true">
                  ♥
                </span>
                <p className="text-2xl" style={heading}>{str(surat.pembuka)}</p>
                <Typewriter text={str(surat.isi)} className="mt-4 text-lg leading-relaxed" />
                <p className="mt-6 text-right" style={{ color: "var(--t-muted)" }}>{str(surat.penutup)}</p>
                <p className="text-right text-2xl" style={heading}>{str(sampul.dari)}</p>
              </Reveal>
            </Block>
          ) : null}

          {galeri && list<Foto>(galeri.foto).length ? (
            <Block kicker="Kenangan" title="Momen kita">
              <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4">
                {list<Foto>(galeri.foto).map((f, i) => (
                  <Reveal key={i} variant="right" delay={i * 0.08} className="w-56 shrink-0 snap-center">
                    <figure className="overflow-hidden rounded-3xl shadow-lg" style={{ background: "var(--t-surface)" }}>
                      <div className="aspect-[4/5]">
                        <Photo src={f.gambar} alt={f.keterangan || `Foto ${i + 1}`} rounded="0" />
                      </div>
                      {f.keterangan ? <figcaption className="p-3 text-center text-sm">{f.keterangan}</figcaption> : null}
                    </figure>
                  </Reveal>
                ))}
              </div>
            </Block>
          ) : null}

          {buket ? (
            <Block kicker="Untukmu" title="Buket bunga">
              <Reveal variant="pop">
                <Bouquet ajakan={str(buket.ajakan)} pesan={str(buket.pesan)} />
              </Reveal>
            </Block>
          ) : null}

          {pertanyaan ? (
            <Block>
              <Reveal variant="pop">
                <Question
                  tanya={str(pertanyaan.tanya)}
                  ya={str(pertanyaan.ya)}
                  tidak={str(pertanyaan.tidak)}
                  jawaban={str(pertanyaan.jawaban)}
                  onYes={() => setFire((f) => f + 1)}
                />
              </Reveal>
            </Block>
          ) : null}

          {hitung && str(hitung.target) ? (
            <Block title={str(hitung.judul) || "Menuju hari spesial"}>
              <Reveal variant="pop">
                <Countdown target={str(hitung.target)} doneText="Hari itu telah tiba 💕" />
              </Reveal>
            </Block>
          ) : null}

          {penutup ? (
            <Block>
              <Reveal className="text-center">
                <p className="text-lg">{str(penutup.pesan)}</p>
                <p className="mt-4 text-3xl" style={heading}>{str(penutup.dari)}</p>
              </Reveal>
            </Block>
          ) : null}

          <footer className={`${mode === "demo" ? "pb-28" : "pb-10"} pt-4 text-center text-xs`} style={{ color: "var(--t-muted)" }}>
            Dibuat dengan Bukado
          </footer>
        </main>
      ) : null}

      <MusicButton src={musicUrl} spotify={data.theme.spotify} autoStart={mode !== "preview"} />
    </div>
  );
}
