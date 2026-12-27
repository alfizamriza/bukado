"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SignaturePad, type SignaturePadHandle } from "../shared/SignaturePad";
import type { RenderMode } from "../types";
import { Fireworks } from "./Fireworks";
import { buildPortalSource } from "./portalSource";
import { StarPortal, TempleNight, WarpField } from "./scenes";
import { createTempleFireworks } from "./templeFireworks";

/** Kirim tanda tangan/harapan penerima ke server (hanya mode live). */
export async function sendResponse(giftSlug: string, form: FormData): Promise<string | null> {
  try {
    const res = await fetch(`/api/janji/${encodeURIComponent(giftSlug)}`, { method: "POST", body: form });
    if (res.ok) return null;
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    return body.error ?? "Gagal mengirim. Coba lagi.";
  } catch {
    return "Koneksi terputus. Coba lagi.";
  }
}

/* ------------------------------------------------------------------ 1. pembuka */
export function Opening({ to, title, onNext }: { to: string; title: string; onNext: () => void }) {
  const [opened, setOpened] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!opened) return undefined;
    const t = setTimeout(() => setReady(true), 3200);
    return () => clearTimeout(t);
  }, [opened]);
  // "Happy New Year 2027" → baris ucapan + tahun (4 digit terakhir) diberi warna aksen.
  const m = /^(.*?)(\s*\d{4})$/.exec(title.trim());
  const words = m ? m[1]! : title.trim();
  const year = m ? m[2]!.trim() : "";

  return (
    <>
      <div className="jt-layer">
        <WarpField speed={15.0} streakOpacity={0.6} tileOpacity={0.9} fov={75} hue={0} saturation={1.0} brightness={1.0} />
        <Fireworks active={opened} burstEveryMs={700} />
      </div>
      <div className="jt-ui">
        {opened ? (
          <div className="jt-open">
            <h1 className="jt-head jt-title" aria-label={title}>
              {/* Huruf per huruf, dikelompokkan per kata agar baris tidak patah di tengah kata. */}
              {words.split(" ").map((word, wi, all) => {
                const offset = all.slice(0, wi).join(" ").length + (wi ? 1 : 0);
                return (
                  <span key={wi} className="w" aria-hidden="true">
                    {[...word].map((ch, i) => (
                      <span key={i} style={{ animationDelay: `${1.1 + (offset + i) * 0.06}s` }}>
                        {ch}
                      </span>
                    ))}
                    {wi < all.length - 1 ? "\u00a0" : null}
                  </span>
                );
              })}
              {year ? (
                <span className="yr" aria-hidden="true" style={{ animationDelay: `${1.3 + words.length * 0.06}s` }}>
                  {year}
                </span>
              ) : null}
            </h1>
            <button type="button" className="jt-btn jt-fade" style={{ visibility: ready ? "visible" : "hidden" }} onClick={onNext}>
              Lanjut ▸
            </button>
          </div>
        ) : (
          <div className="jt-open jt-fade">
            <p className="jt-kicker">Kado tahun baru</p>
            <p className="jt-head" style={{ fontSize: "clamp(2rem,8vw,3.4rem)" }}>
              Untuk {to}
            </p>
            <button type="button" className="jt-btn" onClick={() => setOpened(true)}>
              Buka ✦
            </button>
          </div>
        )}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ 2. surat */
export function LetterSign({
  text,
  question,
  senderSign,
  senderName,
  to,
  mode,
  giftSlug,
  onSigned,
}: {
  text: string;
  question: string;
  senderSign: string;
  senderName: string;
  to: string;
  mode: RenderMode;
  giftSlug?: string;
  onSigned: (dataUrl: string) => void;
}) {
  const pad = useRef<SignaturePadHandle>(null);
  const [hasInk, setHasInk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedOnce, setFailedOnce] = useState(false);

  const sign = async (skipUpload = false) => {
    const blob = await pad.current?.toBlob();
    if (!blob) return;
    const dataUrl = await new Promise<string>((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.readAsDataURL(blob);
    });
    if (mode === "live" && giftSlug && !skipUpload) {
      setBusy(true);
      const form = new FormData();
      form.set("kind", "signature");
      form.set("file", blob, "tanda-tangan.png");
      const err = await sendResponse(giftSlug, form);
      setBusy(false);
      if (err) {
        setError(err);
        setFailedOnce(true);
        return;
      }
    }
    onSigned(dataUrl);
  };

  return (
    <>
      <div className="jt-layer dim">
        <WarpField speed={4.0} streakOpacity={0.35} tileOpacity={0.5} fov={75} hue={0} saturation={1.0} brightness={0.8} />
      </div>
      <div className="jt-ui">
        <article className="jt-letter jt-fade">
          <p className="body">{text}</p>
          <p className="q">{question}</p>
          <div className="jt-signs">
            <div className="jt-sign">
              <div className="box">
                {senderSign ? (
                  // eslint-disable-next-line @next/next/no-img-element -- gambar Storage milik pengirim
                  <img src={senderSign} alt={`Tanda tangan ${senderName || "pengirim"}`} />
                ) : (
                  <span className="hint" style={{ fontFamily: "var(--t-heading)", fontSize: "1.5rem", color: "#2a2018" }}>
                    {senderName}
                  </span>
                )}
              </div>
              <span className="who">{senderName || "Pengirim"} ✓</span>
            </div>
            <div className="jt-sign">
              <div className="box live">
                <SignaturePad ref={pad} ink="#1c140e" label={`Tanda tangan ${to}`} onInkChange={setHasInk} />
                {!hasInk ? <span className="hint">Tanda tangan di sini</span> : null}
              </div>
              <span className="who">{to}</span>
            </div>
          </div>
          <div className="jt-row">
            <button type="button" className="jt-btn ghost" style={{ color: "#2a2018", boxShadow: "inset 0 0 0 1px rgba(60,40,20,.3)" }} disabled={!hasInk || busy} onClick={() => pad.current?.clear()}>
              Ulangi
            </button>
            <button type="button" className="jt-btn" disabled={!hasInk || busy} onClick={() => void sign()}>
              {busy ? "Menyimpan…" : "Tanda tangani ✍️"}
            </button>
          </div>
          {error ? (
            <p className="jt-note err" role="alert">
              {error}{" "}
              {failedOnce ? (
                <button type="button" style={{ textDecoration: "underline" }} onClick={() => void sign(true)}>
                  Lanjut tanpa menyimpan
                </button>
              ) : null}
            </p>
          ) : null}
          {mode === "demo" ? <p className="jt-note">Di kado asli, tanda tangan ini tersimpan untuk pengirim.</p> : null}
        </article>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ 3. kuil + pop-up */
export function TempleStage({ question, onSee }: { question: string; onSee: () => void }) {
  const hooks = useMemo(() => createTempleFireworks({ reducedMotion: typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches }), []);
  const [popup, setPopup] = useState<"wait" | "open" | "later">("wait");
  useEffect(() => {
    const t = setTimeout(() => setPopup((p) => (p === "wait" ? "open" : p)), 3500);
    return () => clearTimeout(t);
  }, []);
  return (
    <>
      <div className="jt-layer">
        <TempleNight variant="temple-night" hooks={hooks} />
      </div>
      {popup === "open" ? (
        <div className="jt-pop" role="alertdialog" aria-modal="true" aria-labelledby="jt-pop-q">
          <div className="jt-glass">
            <div className="msg">
              <strong id="jt-pop-q">{question}</strong>
              <span>Setahun kita, bulan demi bulan.</span>
            </div>
            <div className="acts">
              <button type="button" onClick={() => setPopup("later")}>
                Nanti
              </button>
              <button type="button" onClick={onSee} autoFocus>
                Lihat
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {popup === "later" ? (
        <button type="button" className="jt-pill jt-fade" onClick={() => setPopup("open")}>
          ✨ Moment kita
        </button>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ 4. rak buku */
export type ShelfMonth = { month: number; title: string; story: string; photos: string[] };

export function ShelfStage({ months, header, subheader, year, footer, onNext }: { months: ShelfMonth[]; header: string; subheader: string; year: string; footer: string; onNext: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const payload = useMemo(() => ({ bukadoShelf: { months, header, subheader, year, footer } }), [months, header, subheader, year, footer]);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.bukadoShelfReady) frame.current?.contentWindow?.postMessage(payload, window.location.origin);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [payload]);
  return (
    <>
      <iframe ref={frame} className="jt-frame" src="/janji-tahun-baru/shelf.html" title="Rak buku kenangan" allow="fullscreen" />
      <div className="jt-corner">
        <button type="button" className="jt-btn" onClick={onNext}>
          Lanjut ▸
        </button>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ 5. portal */
export function PortalStage({ label, onGo }: { label: string; onGo: () => void }) {
  const source = useMemo(() => buildPortalSource(label), [label]);
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const frame = host.current?.querySelector("iframe");
      if (!frame || event.source !== frame.contentWindow) return;
      if (event.data?.bukadoPortal === "go") onGo();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onGo]);
  return (
    <div ref={host} className="jt-layer">
      <StarPortal source={source} mode="dark" hue={0} saturation={1.0} brightness={1.0} />
      <div className="jt-portal-copy jt-fade">
        <p className="jt-kicker">Satu langkah lagi</p>
        <p className="big">2027</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ 6. harapan */
export const WISH_MAX = 500;

export function WishStage({ prompt, mode, giftSlug, onSent }: { prompt: string; mode: RenderMode; giftSlug?: string; onSent: (wish: string) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    const wish = text.trim();
    if (!wish) return;
    if (mode === "live" && giftSlug) {
      setBusy(true);
      const form = new FormData();
      form.set("kind", "wish");
      form.set("text", wish);
      const err = await sendResponse(giftSlug, form);
      setBusy(false);
      if (err) return setError(err);
    }
    onSent(wish);
  };
  return (
    <>
      <div className="jt-layer dim">
        <Fireworks burstEveryMs={1600} />
      </div>
      <div className="jt-ui">
        <form
          className="jt-card jt-fade"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <p className="jt-kicker">Harapan 2027</p>
          <label htmlFor="jt-wish" className="jt-head" style={{ display: "block", marginTop: ".5rem", fontSize: "clamp(1.6rem,6vw,2.2rem)" }}>
            {prompt}
          </label>
          <textarea id="jt-wish" value={text} maxLength={WISH_MAX} onChange={(e) => setText(e.target.value)} placeholder="Semoga tahun ini kita…" />
          <p className="jt-count">
            {text.length}/{WISH_MAX}
          </p>
          <div className="jt-row">
            <button type="submit" className="jt-btn" disabled={!text.trim() || busy}>
              {busy ? "Mengirim…" : "Kirim harapan ✦"}
            </button>
          </div>
          {error ? (
            <p className="jt-note err" role="alert" style={{ color: "#ffb4ab" }}>
              {error}
            </p>
          ) : null}
          {mode === "demo" ? <p className="jt-note">Di kado asli, harapan ini terkirim ke pengirim.</p> : null}
        </form>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ 7. penutup */
export function ClosingStage({
  senderSign,
  senderName,
  receiverSign,
  to,
  wish,
  message,
  onReplay,
}: {
  senderSign: string;
  senderName: string;
  receiverSign: string;
  to: string;
  wish: string;
  message: string;
  onReplay: () => void;
}) {
  return (
    <>
      <div className="jt-layer">
        <WarpField speed={6.0} streakOpacity={0.45} tileOpacity={0.7} fov={75} hue={0} saturation={1.0} brightness={0.9} />
        <Fireworks burstEveryMs={1100} />
      </div>
      <div className="jt-ui">
        <div className="jt-card jt-final jt-fade">
          <p className="jt-kicker">Janji kita untuk 2027</p>
          <div className="sigs">
            <div>
              {senderSign ? (
                // eslint-disable-next-line @next/next/no-img-element -- gambar Storage milik pengirim
                <img src={senderSign} alt={`Tanda tangan ${senderName}`} />
              ) : (
                <span style={{ color: "#2a2018", fontFamily: "var(--t-heading)", fontSize: "1.4rem" }}>{senderName}</span>
              )}
            </div>
            <div>
              {receiverSign ? (
                // eslint-disable-next-line @next/next/no-img-element -- data URL lokal dari pad tanda tangan
                <img src={receiverSign} alt={`Tanda tangan ${to}`} />
              ) : (
                <span style={{ color: "#2a2018", fontFamily: "var(--t-heading)", fontSize: "1.4rem" }}>{to}</span>
              )}
            </div>
          </div>
          {wish ? <p className="wish">“{wish}”</p> : null}
          <p className="jt-head" style={{ fontSize: "clamp(1.5rem,6vw,2.1rem)" }}>
            {message}
          </p>
          <div className="jt-row">
            <button type="button" className="jt-btn ghost" onClick={onReplay}>
              ↺ Ulangi dari awal
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
