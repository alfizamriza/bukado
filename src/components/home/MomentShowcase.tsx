"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "./moment-showcase.css";

/*
 * Bagian "Ada template untuk tiap momen" di beranda.
 * Diadaptasi dari ThreeUI BestsellersBookShowcase (source revision SHA-256 7c1ed1ca4a4c):
 * struktur buku 3D, parallax pointer, buka-detail dengan kipas halaman, dan kelopak
 * yang jatuh dipertahankan. Palet diganti token warna brand (--brand-*), konten diisi
 * kategori & template dari katalog, dan elemen fixed di halaman asli (topbar, dock,
 * menu, toast) dibuat relatif terhadap section ini.
 */

export type MomentBook = {
  slug: string;
  name: string;
  kicker: string;
  subtitle: string;
  footer: string;
  description: string;
  /** Warna punggung/belakang buku, berupa token brand seperti "var(--brand-accent)". */
  color: string;
  /** Sampul (thumbnail template) yang dirender di server. */
  cover: ReactNode;
  count: number;
  priceLabel: string | null;
  templates: { slug: string; name: string; tagline: string | null; price: string }[];
};

const BLOSSOMS = [
  { x: "4%", size: "30px", r: "18deg", duration: "10s", delay: "-4s" },
  { x: "16%", size: "19px", r: "74deg", duration: "8.5s", delay: "-1s" },
  { x: "31%", size: "25px", r: "-20deg", duration: "11s", delay: "-7s" },
  { x: "44%", size: "17px", r: "48deg", duration: "9.5s", delay: "-5s" },
  { x: "58%", size: "28px", r: "12deg", duration: "12s", delay: "-8s" },
  { x: "69%", size: "20px", r: "92deg", duration: "9s", delay: "-3s" },
  { x: "79%", size: "32px", r: "32deg", duration: "11.5s", delay: "-6s" },
  { x: "89%", size: "22px", r: "-14deg", duration: "10.5s", delay: "-9s" },
  { x: "96%", size: "16px", r: "56deg", duration: "8s", delay: "-2s" },
];

const SLOTS = ["left", "center", "right"] as const;

export function MomentShowcase({ books, heading, lead }: { books: MomentBook[]; heading: ReactNode; lead: ReactNode }) {
  const stageRef = useRef<HTMLElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const closeRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [mode, setMode] = useState<"gallery" | "detail">("gallery");
  const [hovered, setHovered] = useState<number | null>(null);
  const pointer = useRef({ x: 0, y: 0, cx: -10000, cy: -10000, frame: 0 });
  const modeRef = useRef(mode);
  const selectedRef = useRef(selected);
  // Handler pointer (di luar render) membaca state terbaru lewat ref ini.
  useEffect(() => {
    modeRef.current = mode;
    selectedRef.current = selected;
  }, [mode, selected]);

  const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const updateParallax = useCallback(() => {
    const p = pointer.current;
    p.frame = 0;
    const stage = stageRef.current;
    if (!stage || reduced()) return;

    const sel = selectedRef.current;
    if (modeRef.current === "detail" && sel !== null) {
      const card = cardRefs.current[sel];
      if (!card) return;
      const bounds = card.getBoundingClientRect();
      const bookCenterX = bounds.left + bounds.width / 2;
      const bookCenterY = bounds.top + bounds.height / 2;
      const inViewport = p.cx >= 0 && p.cx <= window.innerWidth && p.cy >= 0 && p.cy <= window.innerHeight;
      const horizontalReach = p.cx < bookCenterX ? Math.max(bookCenterX, 1) : Math.max(window.innerWidth - bookCenterX, 1);
      const verticalReach = p.cy < bookCenterY ? Math.max(bookCenterY, 1) : Math.max(window.innerHeight - bookCenterY, 1);
      const vx = inViewport ? Math.max(-1, Math.min(1, (p.cx - bookCenterX) / horizontalReach)) : -5 / 16;
      const vy = inViewport ? Math.max(-1, Math.min(1, (p.cy - bookCenterY) / verticalReach)) : 0;
      card.style.setProperty("--detail-yaw", `${vx * 16}deg`);
      card.style.setProperty("--detail-pitch", `${vy * -10}deg`);
      return;
    }
    if (modeRef.current !== "gallery") return;

    stage.style.setProperty("--mx", `${p.x * 11}px`);
    stage.style.setProperty("--my", `${p.y * 8}px`);
    cardRefs.current.forEach((card, index) => {
      if (!card) return;
      const depth = index === 1 ? 1 : 0.58;
      card.style.setProperty("--local-x", `${p.x * 15 * depth}px`);
      card.style.setProperty("--local-y", `${p.y * 9 * depth}px`);
    });
  }, []);

  useEffect(() => {
    const p = pointer.current;
    const onMove = (e: PointerEvent) => {
      p.x = e.clientX / window.innerWidth - 0.5;
      p.y = e.clientY / window.innerHeight - 0.5;
      p.cx = e.clientX;
      p.cy = e.clientY;
      if (!p.frame) p.frame = requestAnimationFrame(updateParallax);
    };
    const onLeave = () => {
      p.x = 0;
      p.y = 0;
      p.cx = -10000;
      p.cy = -10000;
      if (!p.frame) p.frame = requestAnimationFrame(updateParallax);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      if (p.frame) cancelAnimationFrame(p.frame);
    };
  }, [updateParallax]);

  const delay = () => (reduced() ? 0 : 700);

  const selectBook = (index: number) => {
    if (modeRef.current === "detail") return;
    const card = cardRefs.current[index];
    card?.style.setProperty("--detail-yaw", "-5deg");
    card?.style.setProperty("--detail-pitch", "0deg");
    setSelected(index);
    setMode("detail");
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    // Di desktop seluruh detail muat dalam satu layar: rapatkan section ke bawah header.
    if (window.innerWidth > 900) stageRef.current?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
    window.setTimeout(() => {
      closeRef.current?.focus({ preventScroll: true });
      if (window.innerWidth > 900 && stageRef.current) stageRef.current.scrollTop = 0;
    }, delay());
  };

  const closeDetail = useCallback(() => {
    if (modeRef.current !== "detail") return;
    setMode("gallery");
    const last = selectedRef.current;
    const card = last !== null ? cardRefs.current[last] : null;
    card?.style.setProperty("--detail-yaw", "-5deg");
    card?.style.setProperty("--detail-pitch", "0deg");
    window.setTimeout(() => {
      setSelected(null);
      card?.focus({ preventScroll: true });
      if (window.innerWidth > 900 && stageRef.current) stageRef.current.scrollTop = 0;
    }, reduced() ? 0 : 700);
  }, []);

  useEffect(() => {
    if (mode !== "detail") return undefined;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeDetail();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mode, closeDetail]);

  const book = selected !== null ? books[selected] : null;
  const isDetail = mode === "detail";

  return (
    <section ref={stageRef} className="ms-stage" id="momen" data-mode={mode} aria-label="Template untuk tiap momen">
      <header className="ms-topbar">
        <h2 className="ms-brand">{heading}</h2>
        <Link className="ms-ticket" href="/katalog">
          Lihat katalog
        </Link>
      </header>
      <p className="ms-lead">{lead}</p>

      <p className="ms-hero-word" aria-hidden="true">
        Momen
      </p>

      <div className="ms-gallery">
        {books.slice(0, 3).map((b, i) => (
          <button
            key={b.slug}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            type="button"
            className={`ms-card${selected === i ? " selected" : ""}`}
            data-slot={SLOTS[i]}
            data-hovered={hovered === i ? "true" : "false"}
            tabIndex={isDetail ? -1 : 0}
            aria-label={`Buka detail ${b.name}`}
            style={{ "--cover-color": b.color } as CSSProperties}
            onClick={() => selectBook(i)}
            onPointerEnter={() => setHovered(i)}
            onPointerLeave={() => setHovered((h) => (h === i ? null : h))}
          >
            <span className="ms-book" aria-hidden="true">
              <span className="ms-book-shadow" />
              <span className="ms-book-back" />
              <span className="ms-page-block" />
              <span className="ms-page-fan">
                <i />
                <i />
                <i />
                <i />
              </span>
              <span className="ms-front-cover">
                <span className="ms-cover-media">{b.cover}</span>
                <span className="ms-cover-copy">
                  <span className="ms-cover-kicker">{b.kicker}</span>
                  <span className="ms-cover-title">{b.name}</span>
                  <span className="ms-cover-subtitle">{b.subtitle}</span>
                  <span />
                  <span className="ms-cover-footer">{b.footer}</span>
                </span>
              </span>
              <span className="ms-open-badge">Buka</span>
            </span>
          </button>
        ))}
      </div>

      <div className="ms-detail-panel" aria-live="polite" aria-hidden={!isDetail} inert={!isDetail}>
        <h3 className="ms-detail-title">{book?.name ?? ""}</h3>
        <div className="ms-detail-scroll" ref={scrollRef} tabIndex={isDetail ? 0 : -1} aria-label="Template di momen ini">
          <p className="ms-detail-description">{book?.description}</p>
          <section className="ms-doc-section">
            <p className="ms-doc-label">Template pilihan</p>
            {book?.templates.length ? (
              <ol className="ms-doc-steps">
                {book.templates.map((t) => (
                  <li key={t.slug}>
                    <span className="ms-doc-step-copy">
                      <Link href={`/template/${t.slug}`}>{t.name}</Link>
                      <span>
                        {t.tagline ? `${t.tagline} · ` : ""}
                        {t.price}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="ms-doc-review">Template baru untuk momen ini segera hadir.</p>
            )}
          </section>
          <section className="ms-doc-section">
            <p className="ms-doc-label">Cocok untuk</p>
            <div className="ms-prompt-block">{book?.footer}</div>
          </section>
          <section className="ms-doc-section">
            <p className="ms-doc-label">Sebelum memilih</p>
            <p className="ms-doc-review">Semua template bisa dicoba tanpa login. Bayar hanya saat mau dipakai, lalu bagikan lewat link dan QR.</p>
          </section>
        </div>
        <div className="ms-bottom-dock">
          <div className="ms-meta-row">
            <div className="ms-stars" aria-hidden="true">
              <span>✦</span>
              <span>✦</span>
              <span>✦</span>
              <span>✦</span>
              <span>✦</span>
            </div>
            <span className="ms-meta-divider" aria-hidden="true" />
            <span className="ms-review-source">{book ? `${book.count} template` : ""}</span>
            <span className="ms-year">{book?.priceLabel ?? ""}</span>
          </div>
          <hr className="ms-detail-rule" />
          <div className="ms-action-rail">
            <Link className="ms-pill ms-pill-paper" href={book ? `/katalog?kategori=${book.slug}` : "/katalog"}>
              Lihat semua
            </Link>
            {book?.templates[0] ? (
              <Link className="ms-pill" href={`/template/${book.templates[0].slug}`}>
                Coba demo
              </Link>
            ) : null}
            <Link className="ms-pill ms-pill-dark" href="/katalog">
              Semua momen
            </Link>
          </div>
        </div>
      </div>

      <button ref={closeRef} type="button" className="ms-close" aria-label="Tutup detail" tabIndex={isDetail ? 0 : -1} onClick={closeDetail}>
        ×
      </button>

      <div className="ms-blossom-field" aria-hidden="true">
        {BLOSSOMS.map((b) => (
          <span
            key={b.x}
            className="ms-blossom"
            style={{ "--blossom-x": b.x, "--blossom-size": b.size, "--blossom-r": b.r, "--blossom-duration": b.duration, "--blossom-delay": b.delay } as CSSProperties}
          >
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        ))}
      </div>
    </section>
  );
}
