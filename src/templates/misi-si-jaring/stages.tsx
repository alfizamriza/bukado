"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { formatDateId, formatTimeId } from "../shared/helpers";
import { sendResponse } from "../shared/respond";
import { SignaturePad, type SignaturePadHandle } from "../shared/SignaturePad";
import type { RenderMode } from "../types";
import { asset, missionNames, quizOptions, reply, SHARDS, type Answer, type Content } from "./content";
import type { Frame, Spot, World } from "./engine";
import { Clock, Detail, Hero, Panel } from "./parts";
import { useBlow } from "./useBlow";

/* Tiap langkah permainan. `world` null = versi sederhana tanpa 3D. */

export type FrameRef = RefObject<((f: Frame) => void) | null>;
type Base = { world: World | null; frameRef: FrameRef; next: () => void };

function place(el: HTMLElement | null | undefined, s: Spot | undefined, min = 0) {
  if (!el) return;
  if (!s || s.on <= 0.02) {
    el.style.visibility = "hidden";
    return;
  }
  const w = Math.max(min, s.w);
  const h = Math.max(min, s.h);
  el.style.visibility = "visible";
  el.style.opacity = String(s.on);
  if (w) {
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
  }
  el.style.transform = `translate(${s.x - w / 2}px, ${s.y - h / 2}px)`;
}

function useFrame(frameRef: FrameRef, fn: (f: Frame) => void) {
  useEffect(() => {
    frameRef.current = fn;
    return () => {
      frameRef.current = null;
    };
  }, [frameRef, fn]);
}

/** Gulir otomatis yang berhenti begitu penerima menggulir sendiri. */
function useGlide() {
  const raf = useRef(0);
  useEffect(() => {
    const stop = () => cancelAnimationFrame(raf.current);
    const names = ["wheel", "touchstart", "keydown"] as const;
    names.forEach((n) => window.addEventListener(n, stop, { passive: true }));
    return () => {
      stop();
      names.forEach((n) => window.removeEventListener(n, stop));
    };
  }, []);
  return useCallback((to: number, seconds: number) => {
    const from = window.scrollY;
    const t0 = performance.now();
    cancelAnimationFrame(raf.current);
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / (seconds * 1000));
      window.scrollTo(0, from + (to - from) * (t * t * (3 - 2 * t)));
      if (t < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }, []);
}
const pageEnd = () => document.documentElement.scrollHeight - window.innerHeight;

/* ---------- Pembuka ---------- */

export function Buka({ content, world, loading, frameRef, next }: Base & { content: Content; loading: boolean }) {
  const cover = useRef<HTMLDivElement>(null);
  const pins = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(0); // 0 peta, 1 di antara gedung, 2 sampai di gang
  const glide = useGlide();
  const draw = useCallback((f: Frame) => {
    const on = Math.max(0, 1 - f.u * 6);
    if (cover.current) {
      cover.current.style.opacity = String(on);
      cover.current.style.visibility = on > 0 ? "visible" : "hidden";
    }
    pins.current?.querySelectorAll<HTMLElement>(".mj-pin").forEach((el, i) => {
      place(el, f.pins[i]);
      el.classList.toggle("flip", (f.pins[i]?.x ?? 0) > window.innerWidth * 0.55);
    });
    setNear(f.u > 0.965 ? 2 : f.u > 0.45 ? 1 : 0);
  }, []);
  useFrame(frameRef, draw);
  const first = content.box ? `Bantu aku cari ${content.box.name}!` : "Kamu sampai juga!";
  return (
    <div className="mj-ui">
      <div ref={pins} aria-hidden="true">
        {world
          ? missionNames(content).map((n, i) => (
              <div key={n} className="mj-pin mj-spot">
                <b>
                  <i>{i + 1}</i>
                </b>
                {n}
              </div>
            ))
          : null}
      </div>
      <div ref={cover} className="mj-cover">
        <h1 className="mj-title">Misi untuk {content.to}</h1>
        {content.line ? <p>{content.line}</p> : null}
        <button type="button" className="mj-btn" disabled={loading} onClick={() => (world ? glide(pageEnd(), 6.5) : next())}>
          {loading ? "Membuka peta…" : "Terima misi"}
        </button>
        {world ? <small>atau gulir untuk turun ke kota</small> : null}
      </div>
      {world && near > 0 ? <Hero pose="ayun-bunga" motion="hang" h={near === 2 ? "min(35dvh, 420px)" : "min(56dvh, 520px)"} style={{ right: "max(-10px, 8vw)" }} /> : null}
      {world && near === 2 ? (
        <div className="mj-foot">
          <Panel title={first}>
            <p>{content.box ? "Jatuh di kotak perkakas itu, entah di bawah apa." : "Aku Si Jaring. Ikut aku, ada yang mau kutunjukkan."}</p>
            <div className="mj-row">
              <button type="button" className="mj-btn" onClick={next}>
                {content.box ? "Buka kotaknya" : "Ikut Si Jaring"}
              </button>
            </div>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}

/* ---------- Misi 1 ---------- */

export type BoxEvents = { wrong: number; clear: boolean; found: boolean };
const TILES = ["palu", "obeng", "kunci pas", "gergaji", "lakban", "tang", "meteran", "bor", "paku"];

export function Kotak({ box, world, next, events }: Base & { box: NonNullable<Content["box"]>; events: BoxEvents }) {
  const [hint, setHint] = useState(false);
  const [gone, setGone] = useState<number[]>([]);
  const [taken, setTaken] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setHint(true), 25_000);
    return () => clearTimeout(t);
  }, []);
  const found = world ? events.found : taken;
  const clear = world ? events.clear : gone.length === TILES.length;
  const message = clear ? "Itu dia! Ambil!" : hint ? box.hint : events.wrong ? "Bukan itu. Geser saja ke luar kotak." : world ? "Seret perkakas ke luar kotak." : "Ketuk perkakas untuk menyingkirkannya.";
  return (
    <div className="mj-ui" style={{ pointerEvents: "none" }}>
      {!world && !found ? (
        <div className="mj-tiles">
          {/* eslint-disable-next-line @next/next/no-img-element -- foto pengguna dari Storage */}
          <img src={box.photo} alt="" />
          {TILES.map((t, i) =>
            gone.includes(i) ? null : (
              <button key={t} type="button" style={{ gridArea: `${Math.floor(i / 3) + 1}/${(i % 3) + 1}` }} aria-label={`Singkirkan ${t}`} onClick={() => setGone((g) => [...g, i])}>
                {t}
              </button>
            ),
          )}
        </div>
      ) : null}
      {!found ? (
        <>
          <div className="mj-wanted" style={{ pointerEvents: "none" }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- foto pengguna dari Storage */}
            <img src={box.photo} alt={box.name} />
            <div>
              <span>Dicari</span>
              <b>{box.name}</b>
            </div>
          </div>
          <Hero key={events.wrong} pose="mikir" motion={events.wrong ? "shake" : "stand"} h="min(25dvh, 250px)" style={{ right: "max(-6px, 4vw)", top: "calc(58px + env(safe-area-inset-top))" }} />
          <div className="mj-foot">
            <p key={message} className="mj-say" role="status" style={{ margin: 0 }}>
              {message}
            </p>
            <div className="mj-row">
              {clear ? (
                <button type="button" className="mj-btn" onClick={() => (world ? world.take() : setTaken(true))}>
                  Ambil {box.name}
                </button>
              ) : world ? (
                <button type="button" className="mj-btn plain" onClick={() => world.assist()}>
                  Singkirkan satu perkakas
                </button>
              ) : null}
            </div>
          </div>
        </>
      ) : (
        <>
          <Hero pose="kaget" motion="stand" h="min(28dvh, 300px)" style={{ right: "max(-6px, 5vw)", top: "calc(58px + env(safe-area-inset-top))" }} />
          <div className="mj-foot">
            <Panel title={`${box.name} ketemu!`}>
              {box.found ? <p>{box.found}</p> : null}
              <div className="mj-row">
                <button type="button" className="mj-btn" onClick={next}>
                  Misi 1 selesai, lanjut
                </button>
              </div>
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- Misi 2 ---------- */

export function Kuis({ quiz, world, next }: Base & { quiz: NonNullable<Content["quiz"]> }) {
  const [shown, setShown] = useState(!world);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [options] = useState(() => quizOptions(new Date()));
  useEffect(() => {
    const t = setTimeout(() => setShown(true), 2800);
    return () => clearTimeout(t);
  }, []);
  if (!shown) return <div className="mj-ui"><Hero pose="ayun-dadah" motion="hang" h="min(60dvh, 560px)" style={{ left: "50%", marginLeft: "calc(min(60dvh, 560px) * -.29)" }} /></div>;
  const right = answer === "hari";
  const big = "min(25dvh, 340px)";
  return (
    <div className="mj-ui">
      {answer ? (
        <div key={answer} className="mj-haha" aria-hidden="true">
          {right ? "HAHAHA!" : answer === "ultah" ? "HIHIHI!" : "HAH?!"}
        </div>
      ) : null}
      <Hero key={`hero-${answer}`} pose={right || answer === "ultah" ? "ketawa" : answer ? "kaget" : "tunjuk"} motion={right || answer === "ultah" ? "laugh" : "stand"} h={big} style={{ left: "max(0px, 7vw)", top: "calc(10dvh + env(safe-area-inset-top))" }} />
      <div className="mj-foot">
        <Panel key={right ? "benar" : "tanya"} title={right ? quiz.right : quiz.question}>
          {right ? (
            <>
              <p>Kuenya sudah siap. Tiup lilinnya, jangan lupa bikin permintaan dulu.</p>
              <div className="mj-row">
                <button type="button" className="mj-btn" onClick={next}>
                  Siap tiup lilin
                </button>
              </div>
            </>
          ) : (
            <>
              <p role="status">{answer ? reply(quiz, answer) : "Jawab yang benar, ya."}</p>
              <div className="mj-options">
                {options.map((o) => (
                  <button key={o.id} type="button" className="mj-btn plain" onClick={() => setAnswer(o.id)}>
                    {o.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </Panel>
      </div>
    </div>
  );
}

export function Lilin({ total, world, frameRef, next, onMic, last }: Base & { total: number; onMic: (on: boolean) => void; last: boolean }) {
  const [lit, setLit] = useState(total);
  const [calm, setCalm] = useState(false);
  const cake = useRef<HTMLButtonElement>(null);
  const draw = useCallback((f: Frame) => place(cake.current, f.cake, 120), []);
  useFrame(frameRef, draw);
  const blow = useCallback(() => {
    world?.blow();
    setLit((n) => Math.max(0, n - 1));
  }, [world]);
  const mic = useBlow(blow);
  const { stop, state } = mic;
  useEffect(() => {
    if (!lit) stop();
  }, [lit, stop]);
  useEffect(() => {
    onMic(state === "dengar" || state === "minta");
    return () => onMic(false);
  }, [state, onMic]);
  // Beri waktu untuk melihat konfeti sebelum panel muncul.
  useEffect(() => {
    if (lit) return;
    const t = setTimeout(() => setCalm(true), world ? 1500 : 0);
    return () => clearTimeout(t);
  }, [lit, world]);
  return (
    <div className="mj-ui">
      {world && lit ? <button ref={cake} type="button" className="mj-spot" aria-label={`Tiup lilin, tersisa ${lit}`} onClick={blow} /> : null}
      {!world ? (
        <div className="mj-candles">
          {Array.from({ length: total }, (_, i) => (
            <button key={i} type="button" disabled={i >= lit} aria-label={i < lit ? `Tiup lilin ${i + 1}` : `Lilin ${i + 1} padam`} onClick={blow}>
              <svg viewBox="0 0 44 92" aria-hidden="true">
                {i < lit ? <path d="M22 4c9 13 11 18 11 24a11 11 0 0 1-22 0c0-6 2-11 11-24Z" fill="#f4a62a" stroke="#100d0e" strokeWidth="3" /> : null}
                <path d="M22 38v10" stroke="#100d0e" strokeWidth="3" />
                <rect x="15" y="48" width="14" height="46" fill="var(--t-primary)" stroke="#100d0e" strokeWidth="3" />
              </svg>
            </button>
          ))}
        </div>
      ) : null}
      {lit ? (
        <div className="mj-foot">
          <p className="mj-say" role="status" style={{ margin: 0 }}>
            {state === "gagal" ? "Mikrofon tidak bisa dipakai. Ketuk kuenya saja." : state === "dengar" ? `Tiup ke arah mikrofon! Tersisa ${lit}` : `Ketuk kue untuk meniup. Tersisa ${lit}`}
          </p>
          <div className="mj-row">
            {state === "mati" ? (
              <button type="button" className="mj-btn plain" onClick={() => void mic.start()}>
                Tiup pakai mikrofon
              </button>
            ) : null}
          </div>
          {state === "mati" ? (
            <small className="mj-note" style={{ color: "#fff6e2", textShadow: "0 1px 4px #000" }}>
              Suaramu tidak direkam.
            </small>
          ) : null}
        </div>
      ) : calm ? (
        <>
          <Hero pose="ketawa" motion="laugh" h="min(30dvh, 320px)" style={{ left: "max(0px, 7vw)", top: "calc(14dvh + env(safe-area-inset-top))" }} />
          <div className="mj-foot">
            <Panel title="Semua lilin padam!">
              <p>{last ? "Permintaanmu sudah dititipkan ke langit." : "Permintaanmu membuka lorong waktu. Jamnya pecah jadi lima, bantu kumpulkan."}</p>
              <div className="mj-row">
                <button type="button" className="mj-btn" onClick={next}>
                  {last ? "Lanjut" : "Masuk lorong waktu"}
                </button>
              </div>
            </Panel>
          </div>
        </>
      ) : null}
    </div>
  );
}

/* ---------- Misi 3 ---------- */

export function Lorong({ content, world, frameRef, next }: Base & { content: Content }) {
  const { memories } = content;
  const [got, setGot] = useState<number[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [uniting, setUniting] = useState(false);
  const layer = useRef<HTMLDivElement>(null);
  const glide = useGlide();
  const waiting = useRef(false);
  const nextRef = useRef(next);
  useEffect(() => {
    nextRef.current = next;
  });
  const draw = useCallback((f: Frame) => {
    // Ucapan menunggu lorong benar-benar terang, bukan hitungan waktu: di perangkat lambat keduanya berbeda.
    if (waiting.current && f.light >= 0.9) {
      waiting.current = false;
      nextRef.current();
      return;
    }
    layer.current?.querySelectorAll<HTMLElement>(".photo").forEach((el, i) => place(el, f.photos[i]));
    layer.current?.querySelectorAll<HTMLElement>(".shard").forEach((el, i) => place(el, f.shards[i], 52));
  }, []);
  useFrame(frameRef, draw);
  const take = (i: number) => {
    world?.collect(i);
    setGot((g) => (g.includes(i) ? g : [...g, i]));
  };
  const all = got.length === SHARDS;
  const counter = (
    <div className="mj-count" role="status">
      <Clock got={got.length} total={SHARDS} />
      <span>
        {got.length} dari {SHARDS} pecahan jam
      </span>
    </div>
  );

  if (!world) {
    const shard = (i: number) =>
      got.includes(i) ? null : (
        <button key={`s${i}`} type="button" className="mj-btn mj-tap" onClick={() => take(i)}>
          Ambil pecahan jam {i + 1}
        </button>
      );
    return (
      <div className="mj-ui">
        <div className="mj-page" style={{ alignContent: "start", paddingTop: 140 }}>
          <div className="mj-album">
            {memories.map((m, k) => (
              <div key={k} style={{ display: "grid", gap: 20 }}>
                <figure>
                  {/* eslint-disable-next-line @next/next/no-img-element -- foto pengguna dari Storage */}
                  <img src={m.src} alt={m.title || `Kenangan ${k + 1}`} />
                  {m.title || m.story ? (
                    <figcaption>
                      <b>{m.title}</b>
                      <p>{m.story}</p>
                    </figcaption>
                  ) : null}
                </figure>
                {Array.from({ length: SHARDS }, (_, i) => i)
                  .filter((i) => Math.floor((i * memories.length) / SHARDS) === k)
                  .map(shard)}
              </div>
            ))}
            {all ? (
              <button type="button" className="mj-btn mj-tap" onClick={next}>
                Satukan jamnya
              </button>
            ) : (
              <p style={{ margin: 0, textAlign: "center" }}>Kumpulkan kelima pecahan jam untuk lanjut.</p>
            )}
          </div>
        </div>
        {counter}
      </div>
    );
  }
  return (
    <div className="mj-ui">
      <div ref={layer} style={{ pointerEvents: "none" }}>
        {memories.map((m, i) => (
          <button key={i} type="button" className="mj-spot photo" style={{ pointerEvents: uniting ? "none" : "auto" }} aria-label={`Buka kenangan ${m.title || i + 1}`} onClick={() => setOpen(i)}>
            <span>{m.title || "Buka kenangan"}</span>
          </button>
        ))}
        {Array.from({ length: SHARDS }, (_, i) => (
          <button key={i} type="button" className="mj-spot shard" style={{ pointerEvents: "auto" }} aria-label={`Ambil pecahan jam ${i + 1}`} onClick={() => take(i)} />
        ))}
      </div>
      {counter}
      {!uniting ? (
        <div className="mj-foot">
          {all ? (
            <Panel title="Jamnya lengkap!">
              <p>Kamu masih boleh melihat-lihat dulu.</p>
              <div className="mj-row">
                <button
                  type="button"
                  className="mj-btn"
                  onClick={() => {
                    world.unite();
                    waiting.current = true;
                    setUniting(true);
                  }}
                >
                  Satukan jamnya
                </button>
              </div>
            </Panel>
          ) : (
            <>
              <p className="mj-say" style={{ margin: 0 }}>
                Gulir untuk maju. Ketuk pecahan jam dan fotonya.
              </p>
              <button type="button" className="mj-btn plain" onClick={() => glide(Math.min(pageEnd(), window.scrollY + window.innerHeight * 0.95), 1.8)}>
                Maju
              </button>
            </>
          )}
        </div>
      ) : null}
      {open !== null ? <Detail memory={memories[open]!} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

/* ---------- Ucapan, undangan, akhir ---------- */

export function Ucapan({ content, next }: { content: Content; next: () => void }) {
  return (
    <div className="mj-ui">
      <div className="mj-page">
        <div className="mj-wish">
          <div>
            <h1 className="mj-title">{content.wish.title}</h1>
            <p className="text">{content.wish.text}</p>
            <div className="mj-row">
              <button type="button" className="mj-btn" onClick={next}>
                {content.dinner ? "Masih ada satu lagi" : "Selesai"}
              </button>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- stiker dari /public */}
          <img src={asset("ketawa")} alt="" />
        </div>
      </div>
    </div>
  );
}

const safeLink = (url: string) => (/^https?:\/\//i.test(url) ? url : "");

export function Undangan({ dinner, to, mode, giftSlug, onDone }: { dinner: NonNullable<Content["dinner"]>; to: string; mode: RenderMode; giftSlug?: string; onDone: (agreed: boolean) => void }) {
  const pad = useRef<SignaturePadHandle>(null);
  const [ink, setInk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [day, time = ""] = dinner.when.split("T");
  const when = [formatDateId(day ?? ""), formatTimeId(time.slice(0, 5)) && `pukul ${formatTimeId(time.slice(0, 5))}`].filter(Boolean).join(", ");
  const map = safeLink(dinner.map);

  const send = async () => {
    if (mode !== "live" || !giftSlug) return onDone(true);
    setBusy(true);
    setError("");
    const blob = await pad.current?.toBlob();
    if (!blob) {
      setBusy(false);
      return setError("Tanda tangan belum terbaca. Coba sekali lagi.");
    }
    const form = new FormData();
    form.set("kind", "signature");
    form.set("file", blob, "tanda-tangan.png");
    const failed = await sendResponse(giftSlug, form);
    setBusy(false);
    if (failed) return setError(failed);
    onDone(true);
  };

  return (
    <div className="mj-ui">
      <div className="mj-page">
        <section className="mj-invite" aria-label={dinner.title}>
          {/* eslint-disable-next-line @next/next/no-img-element -- stiker dari /public */}
          <img src={asset("undang")} alt="" />
          <h1 className="mj-title">{dinner.title}</h1>
          <dl>
            {when ? (
              <div>
                <dt>Waktu</dt>
                <dd>{when}</dd>
              </div>
            ) : null}
            {dinner.place ? (
              <div>
                <dt>Tempat</dt>
                <dd>
                  {dinner.place}
                  {map ? (
                    <>
                      <br />
                      <a href={map} target="_blank" rel="noopener noreferrer">
                        Lihat di peta
                      </a>
                    </>
                  ) : null}
                </dd>
              </div>
            ) : null}
          </dl>
          {dinner.note ? <p style={{ whiteSpace: "pre-line" }}>{dinner.note}</p> : null}
          <p style={{ fontWeight: 700 }}>{dinner.agree}</p>
          <div className="mj-sign">
            <SignaturePad ref={pad} ink="#151012" label={`Tanda tangan ${to}`} onInkChange={setInk} />
            {!ink ? <span>Tanda tangan di sini</span> : null}
          </div>
          {error ? (
            <p className="mj-err" role="alert">
              {error}
            </p>
          ) : null}
          <div className="mj-row">
            <button type="button" className="mj-btn" disabled={!ink || busy} onClick={() => void send()}>
              {busy ? "Mengirim…" : "Aku setuju"}
            </button>
            <button type="button" className="mj-btn plain" disabled={!ink || busy} onClick={() => pad.current?.clear()}>
              Ulangi
            </button>
            <button type="button" className="mj-btn plain" disabled={busy} onClick={() => onDone(false)}>
              Nanti kukabari
            </button>
          </div>
          {mode === "demo" ? <p className="mj-note">Ini demo, jadi tanda tangannya tidak dikirim ke mana pun.</p> : null}
        </section>
      </div>
    </div>
  );
}

export function Akhir({ content, agreed, again }: { content: Content; agreed: boolean; again: () => void }) {
  return (
    <div className="mj-ui">
      <Hero pose="ayun-dadah" motion="hang" h="min(62dvh, 620px)" style={{ left: "50%", marginLeft: "calc(min(62dvh, 620px) * -.29)" }} />
      <div className="mj-foot">
        <Panel title={agreed ? "Sampai ketemu di meja makan!" : "Semua misi selesai!"}>
          <p>
            Terima kasih sudah bermain, {content.to}.{content.from ? ` Salam dari ${content.from}.` : ""}
          </p>
          <div className="mj-row">
            <button type="button" className="mj-btn plain" onClick={again}>
              Main lagi
            </button>
          </div>
        </Panel>
      </div>
    </div>
  );
}
