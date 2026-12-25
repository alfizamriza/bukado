"use client";

import { useState } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { formatDateId, formatTimeId, list, section, str, themeStyle } from "../shared/helpers";
import { Block, Countdown, DemoRibbon, MusicButton, Photo } from "../shared/parts";
import type { TemplateProps } from "../types";
import { janjiSenjaSpec } from "./spec";

type Acara = { nama: string; tanggal: string; mulai: string; selesai: string; tempat: string; alamat: string; peta: string };
type Foto = { gambar: string; keterangan: string };
type Momen = { waktu: string; judul: string; isi: string };
type Rekening = { bank: string; nomor: string; atasNama: string };

/** Langit senja: matahari, awan, bukit. Bergerak pelan (CSS). */
function SunsetSky() {
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="js-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="color-mix(in srgb, var(--t-primary) 70%, #2a1840)" />
          <stop offset=".55" stopColor="var(--t-accent)" />
          <stop offset="1" stopColor="color-mix(in srgb, var(--t-accent) 40%, white)" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#js-sky)" />
      <circle cx="200" cy="205" r="58" fill="#FFE3B0" opacity=".95" className="js-sun" />
      <g fill="#fff" opacity=".35" className="js-clouds">
        <ellipse cx="80" cy="80" rx="46" ry="10" />
        <ellipse cx="320" cy="60" rx="56" ry="11" />
        <ellipse cx="270" cy="120" rx="34" ry="8" />
      </g>
      <path d="M0 240 C80 200 140 230 200 222 C270 212 320 190 400 220 V300 H0Z" fill="color-mix(in srgb, var(--t-primary) 55%, #1d1226)" />
      <path d="M0 262 C90 240 170 270 250 254 C320 240 360 250 400 246 V300 H0Z" fill="color-mix(in srgb, var(--t-primary) 80%, #120b18)" />
      <style>{`
        .js-sun{animation:js-sun 6s ease-in-out infinite alternate}
        .js-clouds{animation:js-cloud 18s linear infinite alternate}
        @keyframes js-sun{to{transform:translateY(-10px)}}
        @keyframes js-cloud{to{transform:translateX(24px)}}
      `}</style>
    </svg>
  );
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="rounded-full px-4 py-1.5 text-sm font-semibold"
      style={{ background: "var(--t-primary)", color: "var(--t-surface)" }}
      onClick={() => {
        navigator.clipboard?.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        });
      }}
    >
      {copied ? "Tersalin ✓" : "Salin"}
    </button>
  );
}

export default function JanjiSenja({ data, mode, musicUrl }: TemplateProps) {
  const [opened, setOpened] = useState(mode === "preview");
  const sampul = section<Record<string, unknown>>(data, "sampul") ?? { visible: true };
  const pembuka = section(data, "pembuka");
  const mempelai = section(data, "mempelai");
  const acara = section(data, "acara");
  const hitung = section(data, "hitungMundur");
  const galeri = section(data, "galeri");
  const cerita = section(data, "cerita");
  const amplop = section(data, "amplop");
  const penutup = section(data, "penutup");

  const namaSatu = str(sampul.namaSatu) || "Mempelai";
  const namaDua = str(sampul.namaDua) || "Mempelai";
  const heading = { fontFamily: "var(--t-heading)", color: "var(--t-primary)" };

  return (
    <div style={themeStyle(janjiSenjaSpec, data)} className="relative min-h-screen overflow-x-hidden">
      {mode === "demo" ? <DemoRibbon /> : null}

      {/* ---------- Sampul ---------- */}
      <header
        className={`relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-6 text-center text-white`}
      >
        <SunsetSky />
        <div className="relative z-10 grid justify-items-center gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.4em] opacity-90">{str(sampul.salam) || "Undangan Pernikahan"}</p>
          {str(sampul.foto) ? (
            <div className="my-2 h-40 w-32 overflow-hidden rounded-t-full border-4 border-white/80 shadow-xl">
              <Photo src={str(sampul.foto)} alt={`${namaSatu} & ${namaDua}`} rounded="0" />
            </div>
          ) : null}
          <h1 className="text-6xl leading-tight drop-shadow-md sm:text-7xl" style={{ fontFamily: "var(--t-heading)" }}>
            {namaSatu}
            <span className="mx-3 inline-block text-4xl opacity-90">&amp;</span>
            {namaDua}
          </h1>
          {str(sampul.tanggal) ? <p className="text-lg opacity-95">{formatDateId(str(sampul.tanggal))}</p> : null}
          {!opened ? (
            <button
              type="button"
              onClick={() => {
                setOpened(true);
                requestAnimationFrame(() => document.getElementById("js-isi")?.scrollIntoView({ behavior: "smooth" }));
              }}
              className="mt-6 rounded-full bg-white px-7 py-3 font-semibold shadow-[0_6px_0_rgba(0,0,0,.2)] transition hover:-translate-y-0.5"
              style={{ color: "var(--t-primary)" }}
            >
              ✉ Buka Undangan
            </button>
          ) : (
            <p className="mt-6 animate-bounce text-sm opacity-90">Gulir ke bawah ↓</p>
          )}
        </div>
      </header>

      {opened ? (
        <main id="js-isi">
          {pembuka ? (
            <Block>
              <Reveal className="text-center">
                <p className="text-sm" style={{ color: "var(--t-muted)" }}>{str(pembuka.salam)}</p>
                <p className="mt-5 text-lg italic leading-relaxed">“{str(pembuka.kutipan)}”</p>
                <p className="mt-3 text-sm font-semibold" style={{ color: "var(--t-accent)" }}>{str(pembuka.sumber)}</p>
              </Reveal>
            </Block>
          ) : null}

          {mempelai ? (
            <Block kicker="Mempelai" title="Kami yang berbahagia">
              <div className="grid gap-10">
                {[
                  { nama: str(mempelai.namaLengkapSatu), ortu: str(mempelai.orangTuaSatu), foto: str(mempelai.fotoSatu) },
                  { nama: str(mempelai.namaLengkapDua), ortu: str(mempelai.orangTuaDua), foto: str(mempelai.fotoDua) },
                ].map((p, i) => (
                  <Reveal key={i} variant={i === 0 ? "left" : "right"} className="grid justify-items-center gap-3 text-center">
                    <div className="h-40 w-40 overflow-hidden rounded-full p-1.5" style={{ background: "var(--t-accent)" }}>
                      <Photo src={p.foto} alt={p.nama || "Mempelai"} rounded="9999px" />
                    </div>
                    <h3 className="text-3xl" style={heading}>{p.nama}</h3>
                    <p className="text-sm" style={{ color: "var(--t-muted)" }}>{p.ortu}</p>
                    {i === 0 ? <p className="mt-4 text-4xl" style={{ ...heading, color: "var(--t-accent)" }}>&amp;</p> : null}
                  </Reveal>
                ))}
              </div>
            </Block>
          ) : null}

          {acara && list<Acara>(acara.daftar).length ? (
            <Block kicker="Waktu & tempat" title="Rangkaian acara">
              <div className="grid gap-5">
                {list<Acara>(acara.daftar).map((a, i) => (
                  <Reveal key={i} variant="up" delay={i * 0.1}>
                    <article className="rounded-3xl p-6 text-center" style={{ background: "var(--t-surface)", boxShadow: "0 10px 0 color-mix(in srgb, var(--t-accent) 30%, transparent)" }}>
                      <h3 className="text-3xl" style={heading}>{a.nama}</h3>
                      <p className="mt-2 font-semibold">{formatDateId(a.tanggal)}</p>
                      {a.mulai ? (
                        <p className="text-sm" style={{ color: "var(--t-muted)" }}>
                          {formatTimeId(a.mulai)}
                          {a.selesai ? ` – ${formatTimeId(a.selesai)}` : " – selesai"}
                        </p>
                      ) : null}
                      {a.tempat ? <p className="mt-3 font-semibold">{a.tempat}</p> : null}
                      {a.alamat ? <p className="text-sm" style={{ color: "var(--t-muted)" }}>{a.alamat}</p> : null}
                      {a.peta ? (
                        <a href={a.peta} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block rounded-full px-5 py-2 text-sm font-semibold" style={{ background: "var(--t-primary)", color: "var(--t-surface)" }}>
                          📍 Lihat peta
                        </a>
                      ) : null}
                    </article>
                  </Reveal>
                ))}
              </div>
            </Block>
          ) : null}

          {hitung && str(hitung.target) ? (
            <Block title={str(hitung.judul) || "Menuju hari bahagia"}>
              <Reveal variant="pop">
                <Countdown target={str(hitung.target)} doneText="Hari bahagia telah tiba!" />
              </Reveal>
            </Block>
          ) : null}

          {cerita && list<Momen>(cerita.momen).length ? (
            <Block kicker="Kisah kami" title="Perjalanan cinta">
              <ol className="relative grid gap-8 border-l-2 pl-6" style={{ borderColor: "var(--t-accent)" }}>
                {list<Momen>(cerita.momen).map((m, i) => (
                  <Reveal as="li" key={i} variant="left" delay={i * 0.08} className="relative">
                    <span className="absolute -left-[33px] top-1 h-4 w-4 rounded-full border-4" style={{ background: "var(--t-surface)", borderColor: "var(--t-primary)" }} />
                    <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "var(--t-accent)" }}>{m.waktu}</p>
                    <h3 className="text-2xl" style={heading}>{m.judul}</h3>
                    <p className="mt-1 leading-relaxed" style={{ color: "var(--t-muted)" }}>{m.isi}</p>
                  </Reveal>
                ))}
              </ol>
            </Block>
          ) : null}

          {galeri && list<Foto>(galeri.foto).length ? (
            <Block kicker="Galeri" title="Momen kami">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {list<Foto>(galeri.foto).map((f, i) => (
                  <Reveal key={i} variant="pop" delay={(i % 3) * 0.08} className="grid gap-1">
                    <div className="aspect-square overflow-hidden rounded-2xl">
                      <Photo src={f.gambar} alt={f.keterangan || `Foto ${i + 1}`} rounded="1rem" />
                    </div>
                    {f.keterangan ? <p className="text-center text-xs" style={{ color: "var(--t-muted)" }}>{f.keterangan}</p> : null}
                  </Reveal>
                ))}
              </div>
            </Block>
          ) : null}

          {amplop && list<Rekening>(amplop.rekening).length ? (
            <Block kicker="Tanda kasih" title="Amplop digital">
              <Reveal className="grid gap-4 text-center">
                <p style={{ color: "var(--t-muted)" }}>{str(amplop.pesan)}</p>
                {list<Rekening>(amplop.rekening).map((r, i) => (
                  <div key={i} className="grid justify-items-center gap-2 rounded-3xl p-5" style={{ background: "var(--t-surface)" }}>
                    <p className="text-sm font-bold uppercase tracking-widest" style={{ color: "var(--t-accent)" }}>{r.bank}</p>
                    <p className="text-2xl font-semibold tracking-wider">{r.nomor}</p>
                    {r.atasNama ? <p className="text-sm" style={{ color: "var(--t-muted)" }}>a.n. {r.atasNama}</p> : null}
                    <CopyButton value={r.nomor} />
                  </div>
                ))}
              </Reveal>
            </Block>
          ) : null}

          {penutup ? (
            <Block>
              <Reveal className="text-center">
                <p className="leading-relaxed">{str(penutup.pesan)}</p>
                <p className="mt-6 text-4xl" style={heading}>{str(penutup.tandaTangan)}</p>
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
