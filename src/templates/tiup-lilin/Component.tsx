"use client";

import { useEffect, useMemo, useState } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { list, section, str, themeStyle } from "../shared/helpers";
import { Block, Confetti, DemoRibbon, MusicButton, Photo, Typewriter } from "../shared/parts";
import type { TemplateProps } from "../types";
import { tiupLilinSpec } from "./spec";

type Foto = { gambar: string; keterangan: string };
type Momen = { waktu: string; judul: string; isi: string };

/** Kue dengan lilin yang padam saat diketuk. */
function Cake({ candles, onAllOut }: { candles: number; onAllOut: () => void }) {
  const [out, setOut] = useState<boolean[]>(() => Array(candles).fill(false));
  const blow = (i: number) => setOut((prev) => (prev[i] ? prev : prev.map((v, k) => (k === i ? true : v))));
  const allOut = out.every(Boolean);
  useEffect(() => {
    if (!allOut) return;
    const t = setTimeout(onAllOut, 250);
    return () => clearTimeout(t);
    // onAllOut sengaja tidak jadi dependensi: cukup dipanggil sekali saat semua padam.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allOut]);
  const gap = 200 / (candles + 1);
  return (
    <svg viewBox="0 0 240 230" className="mx-auto w-full max-w-xs overflow-visible" role="group" aria-label="Kue ulang tahun">
      <ellipse cx="120" cy="214" rx="104" ry="12" fill="#000" opacity=".08" />
      <rect x="22" y="196" width="196" height="14" rx="7" fill="var(--t-surface)" stroke="var(--t-text)" strokeWidth="3" />
      <rect x="36" y="128" width="168" height="70" rx="12" fill="var(--t-accent)" stroke="var(--t-text)" strokeWidth="3" />
      <rect x="52" y="86" width="136" height="46" rx="10" fill="var(--t-primary)" stroke="var(--t-text)" strokeWidth="3" />
      <path d="M52 100 q 11 12 22 0 t 22 0 t 22 0 t 22 0 t 22 0 t 26 0" fill="none" stroke="var(--t-surface)" strokeWidth="6" strokeLinecap="round" />
      <path d="M36 146 q 14 12 28 0 t 28 0 t 28 0 t 28 0 t 28 0 t 28 0" fill="none" stroke="var(--t-surface)" strokeWidth="6" strokeLinecap="round" />
      {Array.from({ length: candles }, (_, i) => {
        const x = 20 + gap * (i + 1);
        return (
          <g key={i}>
            <rect x={x - 5} y="50" width="10" height="38" rx="3" fill="var(--t-surface)" stroke="var(--t-text)" strokeWidth="2.5" />
            <path d={`M${x - 5} 60 l10 -6 M${x - 5} 72 l10 -6 M${x - 5} 84 l10 -6`} stroke="var(--t-primary)" strokeWidth="2.5" />
            {!out[i] ? (
              <path className="tl-flame" d={`M${x} 26 c 8 10 8 18 0 22 c -8 -4 -8 -12 0 -22z`} fill="#FFB547" stroke="#E86A1C" strokeWidth="2" style={{ transformOrigin: `${x}px 48px` }} />
            ) : (
              <path className="tl-smoke" d={`M${x} 46 c -6 -8 6 -12 0 -22`} fill="none" stroke="var(--t-muted)" strokeWidth="2.5" strokeLinecap="round" />
            )}
            <rect
              x={x - 16}
              y="18"
              width="32"
              height="72"
              fill="transparent"
              role="button"
              tabIndex={out[i] ? -1 : 0}
              aria-label={out[i] ? `Lilin ${i + 1} sudah padam` : `Tiup lilin ${i + 1}`}
              style={{ cursor: out[i] ? "default" : "pointer" }}
              onClick={() => blow(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  blow(i);
                }
              }}
            />
          </g>
        );
      })}
      <style>{`
        .tl-flame{animation:tl-flicker .5s ease-in-out infinite alternate}
        .tl-smoke{animation:tl-smoke 1.4s ease-out forwards}
        @keyframes tl-flicker{to{transform:scale(.88,1.08) rotate(4deg)}}
        @keyframes tl-smoke{from{opacity:.9}to{opacity:0;transform:translateY(-14px)}}
      `}</style>
    </svg>
  );
}

export default function TiupLilin({ data, mode, musicUrl }: TemplateProps) {
  const sampul = section<Record<string, unknown>>(data, "sampul") ?? { visible: true };
  const kue = section(data, "kue");
  const ucapan = section(data, "ucapan");
  const galeri = section(data, "galeri");
  const kenangan = section(data, "kenangan");
  const penutup = section(data, "penutup");

  const [fire, setFire] = useState(0);
  const [wished, setWished] = useState(false);
  const style = themeStyle(tiupLilinSpec, data);
  const paletteId = data.theme.palette;
  const colors = useMemo(() => {
    const p = tiupLilinSpec.theme.palettes.find((x) => x.id === paletteId) ?? tiupLilinSpec.theme.palettes[0]!;
    return [p.colors.primary, p.colors.accent, "#ffffff", "#7ED6C1"];
  }, [paletteId]);
  const heading = { fontFamily: "var(--t-heading)", color: "var(--t-primary)" };
  const candles = Math.min(5, Math.max(1, Number(str(kue?.jumlahLilin)) || 3));
  const nama = str(sampul.nama) || "Kamu";

  return (
    <div style={style} className="relative min-h-screen overflow-x-hidden">
      {mode === "demo" ? <DemoRibbon /> : null}
      <Confetti fire={fire} colors={colors} />

      {/* ---------- Sampul ---------- */}
      <header className="relative flex min-h-[100svh] flex-col items-center justify-center gap-4 overflow-hidden px-6 text-center">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {Array.from({ length: 14 }, (_, i) => (
            <span
              key={i}
              className="tl-balloon absolute block rounded-[50%_50%_48%_52%]"
              style={{
                left: `${(i * 37) % 100}%`,
                bottom: `${-10 - (i % 4) * 8}%`,
                width: 34 + (i % 3) * 10,
                height: 44 + (i % 3) * 12,
                background: i % 3 === 0 ? "var(--t-primary)" : i % 3 === 1 ? "var(--t-accent)" : "color-mix(in srgb, var(--t-primary) 40%, white)",
                opacity: 0.85,
                animationDelay: `${(i % 7) * 0.9}s`,
                animationDuration: `${9 + (i % 5)}s`,
              }}
            />
          ))}
        </div>
        <style>{`.tl-balloon{animation:tl-rise linear infinite}@keyframes tl-rise{to{transform:translateY(-130vh) rotate(8deg)}}`}</style>
        <div className="relative z-10 grid justify-items-center gap-3">
          <div className="h-36 w-36 rotate-[-4deg] bg-white p-2 pb-6 shadow-xl">
            <Photo src={str(sampul.foto)} alt={nama} rounded="0" />
          </div>
          <p className="mt-2 text-sm font-bold uppercase tracking-[0.35em]" style={{ color: "var(--t-accent)" }}>
            {str(sampul.salam) || "Selamat Ulang Tahun"}
          </p>
          <h1 className="text-7xl leading-none" style={heading}>{nama}</h1>
          {str(sampul.umur) ? (
            <p className="grid h-20 w-20 place-items-center rounded-full text-4xl font-bold text-white shadow-[0_6px_0_rgba(0,0,0,.15)]" style={{ background: "var(--t-accent)", fontFamily: "var(--t-heading)" }}>
              {str(sampul.umur)}
            </p>
          ) : null}
          <p className="mt-4 animate-bounce text-sm" style={{ color: "var(--t-muted)" }}>Gulir ke bawah ↓</p>
        </div>
      </header>

      <main>
        {kue ? (
          <Block kicker="Make a wish" title="Tiup lilinnya!">
            <Reveal variant="pop" className="grid justify-items-center gap-4 text-center">
              <p style={{ color: "var(--t-muted)" }}>{str(kue.ajakan)}</p>
              <Cake
                key={candles}
                candles={candles}
                onAllOut={() => {
                  setWished(true);
                  setFire((f) => f + 1);
                }}
              />
              <p aria-live="polite" className="min-h-8 text-xl font-semibold" style={{ color: "var(--t-primary)" }}>
                {wished ? str(kue.setelahTiup) || "Yeay! 🎉" : ""}
              </p>
            </Reveal>
          </Block>
        ) : null}

        {ucapan ? (
          <Block kicker="Ucapan" title={str(ucapan.judul) || undefined}>
            <Reveal className="rounded-3xl p-6 text-lg leading-relaxed" style={{ background: "var(--t-surface)", boxShadow: "0 10px 0 color-mix(in srgb, var(--t-primary) 18%, transparent)" }}>
              <Typewriter text={str(ucapan.isi)} />
              {str(ucapan.dari) ? <p className="mt-5 text-right font-semibold" style={{ color: "var(--t-primary)" }}>— {str(ucapan.dari)}</p> : null}
            </Reveal>
          </Block>
        ) : null}

        {galeri && list<Foto>(galeri.foto).length ? (
          <Block kicker="Galeri" title="Momen seru">
            <div className="grid grid-cols-2 gap-5">
              {list<Foto>(galeri.foto).map((f, i) => {
                const rot = [-5, 4, -2, 6, -4, 3, -6, 2][i % 8]!;
                return (
                  <Reveal key={i} variant="drop" delay={(i % 2) * 0.1} rest={`rotate(${rot}deg)`}>
                    <figure className="bg-white p-2.5 pb-3 shadow-lg transition hover:rotate-0">
                      <div className="aspect-square">
                        <Photo src={f.gambar} alt={f.keterangan || `Foto ${i + 1}`} rounded="0" />
                      </div>
                      <figcaption className="mt-2 text-center text-lg text-[#333]" style={{ fontFamily: "var(--tf-caveat), cursive" }}>
                        {f.keterangan}
                      </figcaption>
                    </figure>
                  </Reveal>
                );
              })}
            </div>
          </Block>
        ) : null}

        {kenangan && list<Momen>(kenangan.momen).length ? (
          <Block kicker="Kenangan" title="Perjalanan kita">
            <div className="grid gap-4">
              {list<Momen>(kenangan.momen).map((m, i) => (
                <Reveal key={i} variant={i % 2 ? "right" : "left"} className="flex gap-4 rounded-3xl p-5" style={{ background: "var(--t-surface)" }}>
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-sm font-bold text-white" style={{ background: i % 2 ? "var(--t-accent)" : "var(--t-primary)" }}>
                    {m.waktu}
                  </span>
                  <div>
                    <h3 className="text-xl font-bold" style={{ fontFamily: "var(--t-heading)" }}>{m.judul}</h3>
                    <p className="text-sm" style={{ color: "var(--t-muted)" }}>{m.isi}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </Block>
        ) : null}

        {penutup ? (
          <Block>
            <Reveal variant="pop" className="grid justify-items-center gap-4 text-center">
              <p className="text-lg">{str(penutup.pesan)}</p>
              {str(penutup.dari) ? <p className="text-3xl" style={heading}>{str(penutup.dari)}</p> : null}
              <button type="button" onClick={() => setFire((f) => f + 1)} className="rounded-full px-6 py-3 font-bold text-white shadow-[0_5px_0_rgba(0,0,0,.18)]" style={{ background: "var(--t-primary)" }}>
                🎉 Rayakan lagi
              </button>
            </Reveal>
          </Block>
        ) : null}

        <footer className={`${mode === "demo" ? "pb-28" : "pb-10"} pt-4 text-center text-xs`} style={{ color: "var(--t-muted)" }}>
          Dibuat dengan Bukado
        </footer>
      </main>

      <MusicButton src={musicUrl} spotify={data.theme.spotify} autoStart={mode !== "preview"} />
    </div>
  );
}
