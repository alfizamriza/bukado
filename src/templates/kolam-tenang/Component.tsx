"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { SPOTIFY_TRACK_ID } from "@/lib/spotify";
import { DemoRibbon, MusicButton } from "../shared/parts";
import { SpotifyEmbed, type SpotifyHandle } from "../shared/SpotifyEmbed";
import { list, section, str, themeStyle, wibToEpoch } from "../shared/helpers";
import type { TemplateProps } from "../types";
import { bloom, chipSvg, createMusicBox, hearts, KIND, KNAME, mountBouquet, mountPond, mountStickers, PATTERN, prefersReduced } from "./engine";
import { kolamTenangSpec } from "./spec";
import { KOLAM_CSS } from "./styles";

type Foto = { gambar?: string; keterangan?: string };
type Kenangan = { nama?: string; waktu?: string; cerita?: string };
type Teks = { teks?: string };
type Modal = { t: "letter" } | { t: "photo"; i: number } | null;

/** Posisi titik peta, dipakai berurutan sesuai daftar kenangan. */
const PINS: [number, number][] = [
  [88, 82],
  [228, 74],
  [296, 182],
  [102, 186],
  [352, 56],
  [178, 146],
];
const ISLANDS = [
  "M36 64q30-34 74-12q34 20 12 54q-22 30-64 20q-42-12-22-62z",
  "M176 42q52-22 94 10q32 32 0 62q-32 20-74 0q-42-32-20-72z",
  "M248 152q42-22 84 10q32 32-10 62q-42 20-74-10q-20-32 0-62z",
  "M62 162q32-12 54 10q12 32-20 44q-44 2-34-54z",
  "M336 36q20-8 30 6t-10 22q-26 0-20-28z",
];
const SCENES = [
  ["#ffc08f", "#ff8a8a", "#ffe08a", "#7aa874", "#94bd8a"],
  ["#bfe3f0", "#f6d8c8", "#fff2b0", "#8fb98a", "#a9cf98"],
  ["#8fd3e8", "#f7d9b8", "#fff4c8", "#5fb2c4", "#f0d6a8"],
  ["#1f2a55", "#5b4a8a", "#f6f1d0", "#2b3a4a", "#3c4d5c"],
  ["#f8b7a0", "#b77cc0", "#ffd7a0", "#6d6a8f", "#8a7fa6"],
];
const UNITS = ["hari", "jam", "menit", "detik"];
const HEART_PATH = "M12 21C-5 10 2-3 12 5c10-8 17 5 0 16z";

/** Bilangan semu-acak tetap per indeks (aman untuk render server & klien). */
const seeded = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

/** Ilustrasi pengganti foto yang belum diunggah. */
function Scene({ i }: { i: number }) {
  const [a, b, sun, h1, h2] = SCENES[i % SCENES.length]!;
  const night = i % SCENES.length === 3;
  const people = night ? "#141a2e" : "#3a2a30";
  return (
    <svg viewBox="0 0 160 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`kt-g${i}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="160" height="200" fill={`url(#kt-g${i})`} />
      {night ? Array.from({ length: 14 }, (_, k) => <circle key={k} cx={5 + seeded(k + 1) * 150} cy={5 + seeded(k + 40) * 85} r={0.6 + seeded(k + 80)} fill="#fff" />) : null}
      <circle cx={40 + ((i * 23) % 80)} cy={night ? 50 : 86} r={night ? 14 : 24} fill={sun} opacity=".95" />
      <path d="M0 134q40-30 80-6t80-10V200H0z" fill={h1} />
      <path d="M0 156q50-24 100 0t60-6V200H0z" fill={h2} />
      <g fill={people} opacity=".85">
        <circle cx="72" cy="146" r="5" />
        <rect x="67" y="152" width="10" height="22" rx="5" />
        <circle cx="88" cy="144" r="5" />
        <rect x="83" y="150" width="10" height="24" rx="5" />
        <path d="M76 162h8" stroke={people} strokeWidth="3" />
      </g>
      {night ? null : (
        <svg x="74" y="124" width="12" height="11" viewBox="0 0 24 22">
          <path d={HEART_PATH} fill="#c4203a" />
        </svg>
      )}
    </svg>
  );
}

function PhotoInner({ foto, i }: { foto: Foto; i: number }) {
  if (foto.gambar) {
    // eslint-disable-next-line @next/next/no-img-element -- URL dari Storage user, sudah dikompres saat unggah
    return <img src={foto.gambar} alt={foto.keterangan || `Foto ${i + 1}`} loading="lazy" decoding="async" />;
  }
  return <Scene i={i} />;
}

function daysSince(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.max(0, Math.floor((today - new Date(+m[1]!, +m[2]! - 1, +m[3]!).getTime()) / 864e5));
}

export default function KolamTenang({ data, mode, musicUrl }: TemplateProps) {
  const pembuka = section<Record<string, unknown>>(data, "pembuka") ?? { visible: true };
  const kolam = section<Record<string, unknown>>(data, "kolam") ?? { visible: true };
  const surat = section(data, "surat");
  const foto = section(data, "foto");
  const buket = section(data, "buket");
  const lagu = section(data, "lagu");
  const peta = section(data, "peta");
  const tanya = section(data, "tanya");
  const hitung = section(data, "hitung");
  const penutup = section(data, "penutup");

  const untuk = str(pembuka.untuk) || "Kamu";
  const dari = str(pembuka.dari);
  const fotos = foto ? list<Foto>(foto.foto) : [];
  const alasan = buket ? list<Teks>(buket.alasan).map((a) => str(a.teks)).filter(Boolean) : [];
  const kenangan = peta ? list<Kenangan>(peta.kenangan).slice(0, PINS.length) : [];
  const pertanyaan = tanya ? list<Teks>(tanya.pertanyaan).map((q) => str(q.teks)).filter(Boolean) : [];
  const spotify = data.theme.spotify && SPOTIFY_TRACK_ID.test(data.theme.spotify) ? data.theme.spotify : null;
  const dark = data.theme.palette === "malam";
  const sejak = str(kolam.sejak);
  const target = hitung ? str(hitung.target) : "";

  const tabs = [
    surat && { id: "kt-surat", label: "Surat" },
    fotos.length > 0 && { id: "kt-foto", label: "Foto" },
    alasan.length > 0 && { id: "kt-buket", label: "Buket" },
    lagu && { id: "kt-lagu", label: "Lagu" },
    kenangan.length > 0 && { id: "kt-peta", label: "Peta" },
    pertanyaan.length > 0 && { id: "kt-tanya", label: "Pertanyaan" },
    target && { id: "kt-hitung", label: "Hitung mundur" },
  ].filter((t): t is { id: string; label: string } => Boolean(t));
  const tabKey = tabs.map((t) => t.id).join(",");

  const [stage, setStage] = useState<"intro" | "pond">(mode === "preview" ? "pond" : "intro");
  const [modal, setModal] = useState<Modal>(null);
  const [typed, setTyped] = useState(0);
  const [reason, setReason] = useState<{ text: string; n: number }>({ text: "", n: 0 });
  const [memo, setMemo] = useState(0);
  const [q, setQ] = useState({ i: 0, flip: false });
  const [days, setDays] = useState(0);
  const [cd, setCd] = useState<number[] | "done">([0, 0, 0, 0]);
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [moreGone, setMoreGone] = useState(false);
  const [music, setMusic] = useState({ playing: false, progress: 0, time: "0:00" });

  const root = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLElement>(null);
  const stickers = useRef<HTMLDivElement>(null);
  const bloomRef = useRef<HTMLCanvasElement>(null);
  const waterRef = useRef<HTMLCanvasElement>(null);
  const fishRef = useRef<HTMLCanvasElement>(null);
  const bqRef = useRef<SVGSVGElement>(null);
  const bouquet = useRef<ReturnType<typeof mountBouquet> | null>(null);
  const box = useRef<ReturnType<typeof createMusicBox> | null>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const spotifyPlayer = useRef<SpotifyHandle>(null);
  const vizRef = useRef<HTMLDivElement>(null);
  const darkRef = useRef(dark);
  const pond = useRef<ReturnType<typeof mountPond> | null>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const sheet = useRef<HTMLDivElement>(null);

  const burst = (el: Element, n: number, yFrac = 0) => {
    if (!root.current) return;
    const r = el.getBoundingClientRect();
    hearts(root.current, r.left + r.width / 2, r.top + r.height * yFrac, n);
  };

  /* Pembuka: stiker kucing & bunga. */
  useEffect(() => {
    if (stage !== "intro" || !introRef.current || !stickers.current || !root.current) return;
    return mountStickers(introRef.current, stickers.current, root.current);
  }, [stage]);

  /* Kolam. */
  useEffect(() => {
    darkRef.current = dark;
    pond.current?.redraw();
  }, [dark]);
  useEffect(() => {
    if (stage !== "pond" || !waterRef.current || !fishRef.current) return;
    const p = mountPond(waterRef.current, fishRef.current, () => darkRef.current);
    pond.current = p;
    return () => {
      p.stop();
      pond.current = null;
    };
  }, [stage]);

  /* Muncul saat discroll. */
  useEffect(() => {
    if (stage !== "pond" || !root.current) return;
    const els = root.current.querySelectorAll(".kt-reveal");
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")), { threshold: 0.12 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [stage, tabKey]);

  /* Tab aktif mengikuti bagian yang sedang dibaca. */
  useEffect(() => {
    if (stage !== "pond") return;
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActiveTab(e.target.id)), { rootMargin: "-45% 0px -50% 0px" });
    tabKey.split(",").forEach((id) => {
      const el = id && document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [stage, tabKey]);
  useEffect(() => {
    if (!activeTab) return;
    root.current?.querySelector(`.kt-nav a[href="#${activeTab}"]`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: prefersReduced() ? "auto" : "smooth" });
  }, [activeTab]);

  /* Tombol "Masih ada lagi" hilang di dekat akhir halaman. */
  useEffect(() => {
    if (stage !== "pond") return;
    const onScroll = () => setMoreGone(scrollY + innerHeight > document.documentElement.scrollHeight - 160);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, [stage]);

  /* Hitungan hari bersama. */
  useEffect(() => {
    if (stage !== "pond") return;
    const total = daysSince(sejak);
    if (total === null) return;
    if (prefersReduced()) {
      const id = requestAnimationFrame(() => setDays(total));
      return () => cancelAnimationFrame(id);
    }
    const t0 = performance.now();
    let id = 0;
    const f = (n: number) => {
      const p = Math.min(1, (n - t0) / 1600);
      setDays(Math.round(total * (1 - (1 - p) ** 3)));
      if (p < 1) id = requestAnimationFrame(f);
    };
    id = requestAnimationFrame(f);
    return () => cancelAnimationFrame(id);
  }, [stage, sejak]);

  /* Hitung mundur. */
  useEffect(() => {
    const end = target ? wibToEpoch(target) : null;
    if (end === null) return;
    const tick = () => {
      const diff = end - Date.now();
      if (diff <= 0) return setCd("done");
      const s = Math.floor(diff / 1000);
      setCd([Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60]);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);

  /* Buket. */
  useEffect(() => {
    if (stage !== "pond" || !bqRef.current || alasan.length === 0) return;
    bouquet.current = mountBouquet(bqRef.current);
    return () => {
      bouquet.current = null;
    };
  }, [stage, alasan.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps -- cukup saat buket muncul/hilang

  /* Surat: efek mengetik. */
  const letter = str(surat?.isi);
  useEffect(() => {
    if (modal?.t !== "letter") return;
    if (prefersReduced()) {
      const id = requestAnimationFrame(() => setTyped(letter.length));
      return () => cancelAnimationFrame(id);
    }
    const id = setInterval(() => setTyped((n) => (n >= letter.length ? n : n + 1)), 28);
    return () => clearInterval(id);
  }, [modal, letter]);

  /* Modal: fokus & tombol Escape. */
  useEffect(() => {
    if (!modal) return;
    sheet.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeModal();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [modal]);

  /* Visualizer kotak musik. */
  useEffect(() => {
    const bars = vizRef.current ? Array.from(vizRef.current.children) as HTMLElement[] : [];
    if (!music.playing) {
      bars.forEach((b) => (b.style.height = "8%"));
      return;
    }
    const buf = new Uint8Array(32);
    let id = 0;
    const loop = () => {
      if (box.current && !musicUrl) box.current.levels(buf);
      bars.forEach((b, i) => {
        const v = musicUrl ? 20 + Math.random() * 70 : Math.max(8, ((buf[i + 1] ?? 0) / 255) * 100);
        b.style.height = `${v}%`;
      });
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [music.playing, musicUrl]);

  /* Bersihkan audio saat komponen dilepas. */
  useEffect(() => () => box.current?.close(), []);

  const openModal = (m: Exclude<Modal, null>) => {
    lastFocus.current = document.activeElement as HTMLElement | null;
    if (m.t === "letter") setTyped(0);
    setModal(m);
  };
  function closeModal() {
    setModal(null);
    lastFocus.current?.focus();
  }

  const stopMusic = () => {
    box.current?.stop();
    audio.current?.pause();
    setMusic((m) => ({ ...m, playing: false }));
  };
  const playMusic = async () => {
    try {
      if (musicUrl && audio.current) {
        await audio.current.play();
      } else {
        box.current ??= createMusicBox((progress, sec) => setMusic((m) => ({ ...m, progress, time: `0:${String(Math.floor(sec)).padStart(2, "0")}` })));
        await box.current.play();
      }
      setMusic((m) => ({ ...m, playing: true }));
    } catch {
      setMusic((m) => ({ ...m, playing: false, time: "–" }));
    }
  };

  const toPond = () => {
    setStage("pond");
    scrollTo(0, 0);
  };
  const openGift = (el: HTMLButtonElement) => {
    // Musik pustaka diputar dalam gestur klik ini (aturan autoplay browser).
    if (mode !== "preview" && lagu && musicUrl && !spotify && audio.current) {
      audio.current.play().then(() => setMusic((m) => ({ ...m, playing: true }))).catch(() => undefined);
    }
    // Lagu Spotify di bagian lagu: diputar pada klik yang sama (Spotify iFrame API).
    if (mode !== "preview" && lagu && spotify) spotifyPlayer.current?.play();
    const r = el.getBoundingClientRect();
    if (prefersReduced() || !bloomRef.current) return toPond();
    burst(el, 10);
    bloom(bloomRef.current, r.left + r.width / 2, r.top + r.height / 2, toPond);
  };
  const replay = () => {
    stopMusic();
    setModal(null);
    root.current?.querySelectorAll(".kt-reveal").forEach((el) => el.classList.remove("in"));
    setStage("intro");
  };

  const pickFlower = (kind: string) => {
    bouquet.current?.add(kind);
    setReason((r) => ({ text: alasan[r.n % alasan.length] ?? "", n: r.n + 1 }));
    if (bqRef.current) burst(bqRef.current, 3, 0.3);
  };
  const resetBouquet = () => {
    bouquet.current?.seed();
    setReason({ text: "", n: 0 });
  };

  const nextQuestion = () => {
    if (prefersReduced()) return setQ((s) => ({ i: (s.i + 1) % pertanyaan.length, flip: false }));
    setQ((s) => ({ ...s, flip: true }));
    setTimeout(() => setQ((s) => ({ i: (s.i + 1) % pertanyaan.length, flip: false })), 260);
  };

  const scrollNext = () => {
    const secs = tabs.map((t) => document.getElementById(t.id)).filter((el): el is HTMLElement => Boolean(el));
    const nx = secs.find((s) => s.getBoundingClientRect().top > 110) ?? root.current?.querySelector(".kt-footer");
    nx?.scrollIntoView({ behavior: prefersReduced() ? "auto" : "smooth" });
  };

  const words = (str(pembuka.judul) || "sesuatu yang indah akan terjadi").split(/\s+/).filter(Boolean);
  const memoItem = kenangan[Math.min(memo, kenangan.length - 1)];
  const route = kenangan.length > 1 ? "M" + kenangan.map((_, i) => PINS[i]!.join(" ")).join(" L") : "";
  const qText = pertanyaan[q.i % Math.max(1, pertanyaan.length)] ?? "";
  const style = { ...themeStyle(kolamTenangSpec, data), "--pat": PATTERN, "--kt-bottom": mode === "demo" ? "76px" : "0px" } as CSSProperties;

  return (
    <div ref={root} className={`kt${dark ? " dark" : ""}`} style={style}>
      <style>{KOLAM_CSS}</style>
      {mode === "demo" ? <DemoRibbon /> : null}
      {musicUrl ? <audio ref={audio} src={musicUrl} loop preload="none" onTimeUpdate={(e) => {
        const a = e.currentTarget;
        const sec = Math.floor(a.currentTime);
        setMusic((m) => ({ ...m, progress: a.duration ? a.currentTime / a.duration : 0, time: `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}` }));
      }} /> : null}

      {stage === "intro" ? (
        <section ref={introRef} className="kt-intro" aria-label="Pembuka">
          <div ref={stickers} />
          <div className="kt-hello">
            <p className="kt-psst">{str(pembuka.bisikan) || "psst… sebuah rahasia kecil"}</p>
            <h1>
              {words.map((w, i) => (
                <span key={i}>
                  <span className="w" style={{ animationDelay: `${i * 0.1}s` }}>
                    {w}
                  </span>{" "}
                </span>
              ))}
            </h1>
            <p className="kt-for">
              untuk{" "}
              <span>
                {untuk}
                <svg viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 8q25-8 48-2t48-2" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
                </svg>
              </span>
            </p>
            <button type="button" className="kt-open" onClick={(e) => openGift(e.currentTarget)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7c-2-4-7-4-6-1s6 1 6 1c0 0 5 2 6-1s-4-3-6 1" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
              </svg>
              Buka hadiahmu
            </button>
            <small className="kt-hint">ketuk kucingnya juga, mereka suka disapa</small>
          </div>
        </section>
      ) : null}
      <canvas ref={bloomRef} className="kt-bloom" hidden aria-hidden="true" />

      {stage === "pond" ? (
        <div>
          <canvas ref={waterRef} className="kt-water" aria-hidden="true" />
          <canvas ref={fishRef} className="kt-fish" aria-label="Kolam berisi ikan koi; ketuk air untuk memberi makan" />
          <main className="kt-main">
            <header className="kt-card kt-hero kt-reveal">
              <p className="hand">
                untuk {untuk}
                {dari ? `, dari ${dari}` : ""}
              </p>
              <h1>{str(kolam.judul) || "Kolam Tenang"}</h1>
              <p className="kt-soft">
                Ketuk airnya untuk memberi makan ikan.{" "}
                {daysSince(sejak) !== null ? (
                  <>
                    Sudah <b className="kt-days">{days}</b> hari kita bersama, dan aku menyimpan semuanya di sini.
                  </>
                ) : (
                  "Aku menyimpan semuanya di sini."
                )}
              </p>
            </header>

            {tabs.length > 1 ? (
              <nav className="kt-nav" aria-label="Bagian hadiah">
                {tabs.map((t) => (
                  <a key={t.id} href={`#${t.id}`} className={activeTab === t.id ? "on" : undefined}>
                    {t.label}
                  </a>
                ))}
              </nav>
            ) : null}

            {surat ? (
              <section id="kt-surat" className="kt-card kt-letter kt-reveal">
                <button type="button" className="kt-env" aria-label="Buka surat" onClick={() => openModal({ t: "letter" })}>
                  <svg viewBox="0 0 150 110" aria-hidden="true">
                    <rect x="4" y="8" width="142" height="96" rx="10" fill="#f3e2c7" />
                    <path d="M4 18l71 50 71-50" fill="#ead3b0" />
                    <path d="M4 104l56-44M146 104L90 60" stroke="#d8bd95" strokeWidth="2" />
                    <path d="M4 18l71 50 71-50" fill="none" stroke="#d8bd95" strokeWidth="2" />
                    <circle cx="75" cy="66" r="15" fill="#b8213a" />
                    <circle cx="75" cy="66" r="11" fill="none" stroke="#8e1429" strokeWidth="1.5" />
                    <path d="M75 73c-8-5-6-11-2-11 1 0 2 1 2 2 0-1 1-2 2-2 4 0 6 6-2 11z" fill="#f6c2c9" />
                  </svg>
                </button>
                <div>
                  <p className="kt-lbl">Surat</p>
                  <h2>{str(surat.judul) || "Sebuah catatan di air"}</h2>
                  {str(surat.pengantar) ? <p className="kt-soft">{str(surat.pengantar)}</p> : null}
                  <button type="button" className="kt-btn kt-wine" onClick={() => openModal({ t: "letter" })}>
                    Buka surat
                  </button>
                </div>
              </section>
            ) : null}

            {fotos.length > 0 ? (
              <section id="kt-foto" className="kt-card kt-reveal">
                <p className="kt-lbl">Foto</p>
                <h2>{str(foto?.judul) || "Potongan hari-hari kita"}</h2>
                <div className="kt-strip">
                  {fotos.map((f, i) => (
                    <button key={i} type="button" className="kt-pol" style={{ "--r": `${(seeded(i + 7) * 8 - 4).toFixed(1)}deg` } as CSSProperties} onClick={() => openModal({ t: "photo", i })} aria-label={`Lihat ${f.keterangan || `foto ${i + 1}`}`}>
                      <span className="kt-ph" style={{ display: "block" }}>
                        <PhotoInner foto={f} i={i} />
                      </span>
                      {f.keterangan ? <span className="cap">{f.keterangan}</span> : null}
                    </button>
                  ))}
                </div>
                <small>Ketuk foto untuk memperbesar.</small>
              </section>
            ) : null}

            {alasan.length > 0 ? (
              <section id="kt-buket" className="kt-card kt-reveal">
                <p className="kt-lbl">Buket</p>
                <h2>{str(buket?.judul) || "Satu bunga, satu alasan"}</h2>
                <div className="kt-bqwrap">
                  <svg ref={bqRef} className="kt-bq" viewBox="0 0 240 300" role="img" aria-label="Buket bunga yang kamu rangkai" />
                  <div>
                    <p key={reason.n} className={`kt-reason${reason.n ? " new" : ""}`} aria-live="polite">
                      {reason.text || "Petik bunga di bawah. Tiap bunga membawa satu alasan aku sayang kamu."}
                    </p>
                    <div className="kt-chips">
                      {Object.keys(KIND).map((k) => (
                        <button key={k} type="button" className="kt-chip" onClick={() => pickFlower(k)}>
                          <span dangerouslySetInnerHTML={{ __html: chipSvg(k) }} style={{ display: "flex" }} />
                          {KNAME[k]}
                        </button>
                      ))}
                    </div>
                    <p className="kt-count">
                      <b>{reason.n}</b> alasan terkumpul{" "}
                      <button type="button" className="kt-linkb" onClick={resetBouquet}>
                        rangkai ulang
                      </button>
                    </p>
                  </div>
                </div>
              </section>
            ) : null}

            {lagu ? (
              <section id="kt-lagu" className={`kt-card kt-player kt-reveal${music.playing ? " on" : ""}`}>
                <div className="kt-disc" aria-hidden="true">
                  <svg viewBox="0 0 140 140">
                    <g className="spin">
                      <circle cx="70" cy="70" r="66" fill="#241a1d" />
                      <circle cx="70" cy="70" r="54" fill="none" stroke="#3a2c30" strokeWidth="1" />
                      <circle cx="70" cy="70" r="44" fill="none" stroke="#3a2c30" strokeWidth="1" />
                      <circle cx="70" cy="70" r="34" fill="none" stroke="#3a2c30" strokeWidth="1" />
                      <circle cx="70" cy="70" r="24" fill="#c4203a" />
                      <path d="M70 78c-10-6-8-14-3-14 1 0 2 1 3 3 1-2 2-3 3-3 5 0 7 8-3 14z" fill="#fde3e7" />
                      <circle cx="70" cy="70" r="3" fill="#241a1d" />
                      <path d="M30 40a50 50 0 0 1 30-22" stroke="rgba(255,255,255,.18)" strokeWidth="4" fill="none" strokeLinecap="round" />
                    </g>
                  </svg>
                </div>
                <div>
                  <p className="kt-lbl">Lagu</p>
                  <h2>{str(lagu.judul) || "Kotak musik kita"}</h2>
                  {str(lagu.keterangan) ? <p className="kt-soft">{str(lagu.keterangan)}</p> : null}
                  {spotify ? (
                    <div className="kt-spotify">
                      <SpotifyEmbed id={spotify} ref={spotifyPlayer} />
                    </div>
                  ) : (
                    <>
                      <div className="kt-ctl">
                        <button type="button" className="kt-play" aria-label={music.playing ? "Jeda lagu" : "Putar lagu"} onClick={() => (music.playing ? stopMusic() : void playMusic())}>
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d={music.playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4l13 8-13 8z"} fill="#fff" />
                          </svg>
                        </button>
                        <div className="kt-bar">
                          <i style={{ width: `${music.progress * 100}%` }} />
                        </div>
                        <span className="kt-time">{music.time}</span>
                      </div>
                      <div ref={vizRef} className="kt-viz" aria-hidden="true">
                        {Array.from({ length: 28 }, (_, i) => (
                          <i key={i} />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </section>
            ) : null}

            {kenangan.length > 0 ? (
              <section id="kt-peta" className="kt-card kt-reveal">
                <p className="kt-lbl">Peta kenangan</p>
                <h2>{str(peta?.judul) || "Tempat-tempat yang jadi milik kita"}</h2>
                <div className="kt-map">
                  <svg viewBox="0 0 400 250" role="group" aria-label={`Peta kenangan dengan ${kenangan.length} titik`}>
                    <rect width="400" height="250" fill="#bfe3e6" />
                    {Array.from({ length: 7 }, (_, i) => (
                      <path key={i} d={`M${10 + i * 57} ${30 + ((i * 31) % 190)}q8-5 16 0t16 0`} stroke="#9fd0d6" strokeWidth="2" fill="none" />
                    ))}
                    {ISLANDS.map((d, i) => (
                      <g key={i}>
                        <path d={d} fill="#f6ecd6" stroke="#c9b18a" strokeWidth="2" />
                        <path d={d} fill="none" stroke="#a7c79a" strokeWidth="5" opacity=".35" />
                      </g>
                    ))}
                    <path d="M70 70l6-8 6 8zM200 70l7-9 7 9zM214 66l5-7 5 7zM300 168l6-8 6 8z" fill="#8fb27f" />
                    {route ? <path className="route" d={route} stroke="#c4203a" strokeWidth="2.4" fill="none" strokeLinecap="round" /> : null}
                    {kenangan.map((k, i) => {
                      const [x, y] = PINS[i]!;
                      return (
                        <g
                          key={i}
                          className={`pin${i === memo ? " sel" : ""}`}
                          tabIndex={0}
                          role="button"
                          aria-label={k.nama || `Kenangan ${i + 1}`}
                          onClick={() => setMemo(i)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setMemo(i);
                            }
                          }}
                        >
                          <circle className="halo" cx={x} cy={y} r="9" fill="#c4203a" opacity=".4" />
                          <circle className="dot" cx={x} cy={y} r="9" fill="#5b1d2f" stroke="#fff" strokeWidth="2.5" />
                          <text x={x} y={y + 3.8} textAnchor="middle" style={{ fill: "#fff", fontSize: 10 }}>
                            {i + 1}
                          </text>
                          <text x={x} y={y + 24} textAnchor="middle">
                            {k.nama}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
                {memoItem ? (
                  <div key={memo} className="kt-memo" aria-live="polite">
                    {memoItem.waktu ? <span className="when">{memoItem.waktu}</span> : null}
                    <h3>{memoItem.nama}</h3>
                    {memoItem.cerita ? <p>{memoItem.cerita}</p> : null}
                  </div>
                ) : null}
              </section>
            ) : null}

            {pertanyaan.length > 0 ? (
              <section id="kt-tanya" className="kt-card kt-reveal">
                <p className="kt-lbl">Pertanyaan cinta</p>
                <h2>{str(tanya?.judul) || "Jawab sambil senyum, ya"}</h2>
                <div className="kt-qwrap">
                  <div className={`kt-q${q.flip ? " flip" : ""}`} aria-live="polite">
                    <span>
                      {(q.i % pertanyaan.length) + 1} dari {pertanyaan.length}
                    </span>
                    <p>{qText}</p>
                  </div>
                </div>
                {pertanyaan.length > 1 ? (
                  <button type="button" className="kt-btn kt-mint" onClick={nextQuestion}>
                    Pertanyaan berikutnya
                  </button>
                ) : null}
              </section>
            ) : null}

            {target ? (
              <section id="kt-hitung" className="kt-card kt-reveal">
                <p className="kt-lbl">Hitung mundur</p>
                <h2>{cd === "done" ? "Hari ini harinya!" : str(hitung?.judul) || "Menuju hari spesial kita"}</h2>
                <div className="kt-cd">
                  {UNITS.map((u, i) => (
                    <div key={u}>
                      <b>{cd === "done" ? 0 : cd[i]}</b>
                      <span>{u}</span>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            <footer className="kt-card kt-footer kt-reveal">
              <p className="hand">{str(penutup?.pesan) || "dibuat pelan-pelan, khusus untukmu."}</p>
              <button type="button" className="kt-btn kt-ghost" onClick={replay}>
                Putar ulang dari awal
              </button>
              <small>Dibuat dengan Bukado</small>
            </footer>
          </main>

          <button type="button" className="kt-love" aria-label="Kirim hati" onClick={(e) => burst(e.currentTarget, 12, 0.2)}>
            <svg viewBox="0 0 24 22" aria-hidden="true">
              <path d={HEART_PATH} fill="#c4203a" />
            </svg>
          </button>
          {tabs.length > 0 ? (
            <button type="button" className={`kt-more${moreGone ? " gone" : ""}`} onClick={scrollNext}>
              Masih ada lagi
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 9l7 7 7-7" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
              </svg>
            </button>
          ) : null}
          {lagu ? null : <MusicButton src={musicUrl} spotify={spotify} autoStart={mode !== "preview"} />}
        </div>
      ) : null}

      {modal ? (
        <div className="kt-modal" onClick={(e) => e.target === e.currentTarget && closeModal()}>
          <div ref={sheet} className="kt-sheet" role="dialog" aria-modal="true" aria-label={modal.t === "letter" ? "Surat" : "Foto"}>
            {modal.t === "letter" ? (
              <>
                {dari ? <p className="kt-lbl">dari {dari}</p> : null}
                <h3>{str(surat?.judul) || "Sebuah catatan di air"}</h3>
                <div className={`kt-ltr${typed >= letter.length ? " done" : ""}`} title="Ketuk untuk menampilkan semua" onClick={() => setTyped(letter.length)}>
                  {letter.slice(0, typed)}
                </div>
                {dari ? (
                  <p className="hand" style={{ fontSize: 24, textAlign: "right", margin: "4px 0 0" }}>
                    {dari}
                  </p>
                ) : null}
                <button type="button" className="kt-btn kt-wine" onClick={closeModal}>
                  Selesai
                </button>
              </>
            ) : (
              <>
                <div className="kt-big">
                  <PhotoInner foto={fotos[modal.i] ?? {}} i={modal.i} />
                </div>
                {fotos[modal.i]?.keterangan ? (
                  <h3 className="hand" style={{ fontSize: 30, margin: "12px 0 0" }}>
                    {fotos[modal.i]!.keterangan}
                  </h3>
                ) : null}
                <button type="button" className="kt-btn kt-wine" onClick={closeModal}>
                  Tutup
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
