"use client";

import { useEffect, useRef } from "react";
import s from "./HomeMotion.module.css";

/*
 * Interaksi beranda: header menyusut, scroll halus, kursor khusus, tombol magnet,
 * kartu miring (data-tilt), kartu sorot (data-spotlight), dan paralaks (data-parallax).
 * Satu loop rAF untuk semuanya; loop berhenti sendiri saat tidak ada yang bergerak.
 * Efek pointer hanya untuk mouse, dan semuanya mati saat prefers-reduced-motion.
 */

const MAGNET_RANGE = 46;
const MAGNET_PULL = 0.32;
const TILT_DEGREES = 9;

type Spring = { x: number; y: number; tx: number; ty: number };

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Gerakkan nilai menuju target; true bila masih bergerak. `ease` = bagian jarak yang ditempuh per 16 ms. */
function step(p: Spring, ease: number, frames: number): boolean {
  const k = 1 - (1 - ease) ** frames;
  p.x += (p.tx - p.x) * k;
  p.y += (p.ty - p.y) * k;
  if (Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > 0.02) return true;
  p.x = p.tx;
  p.y = p.ty;
  return false;
}

export function HomeMotion() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const off = new AbortController();
    const { signal } = off;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = !calm && matchMedia("(hover: hover) and (pointer: fine)").matches;

    let raf = 0;
    let last = 0;
    const wake = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    /* ---------- Header + paralaks ---------- */
    const floats = calm ? [] : [...document.querySelectorAll<HTMLElement>("[data-parallax]")];
    const onScroll = () => {
      const max = html.scrollHeight - innerHeight;
      html.toggleAttribute("data-scrolled", scrollY > 40);
      html.style.setProperty("--scroll-progress", String(max > 0 ? clamp(scrollY / max, 0, 1) : 0));
      for (const el of floats) el.style.translate = `0 ${(scrollY * Number(el.dataset.parallax)).toFixed(1)}px`;
    };
    addEventListener("scroll", onScroll, { passive: true, signal });
    addEventListener("resize", onScroll, { signal });
    onScroll();

    /* ---------- Scroll halus untuk roda mouse (touchpad sudah halus sendiri) ---------- */
    let glide: { pos: number; target: number } | null = null;
    const onWheel = (e: WheelEvent) => {
      const notches = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY ?? 0;
      const isWheel = e.deltaMode === 1 || (Math.abs(e.deltaY) >= 50 && notches % 120 === 0);
      if (!isWheel || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        glide = null;
        return;
      }
      e.preventDefault();
      glide ??= { pos: scrollY, target: scrollY };
      glide.target = clamp(glide.target + e.deltaY * (e.deltaMode === 1 ? 34 : 1), 0, html.scrollHeight - innerHeight);
      wake();
    };
    const stopGlide = () => {
      glide = null;
    };
    if (mouse) {
      addEventListener("wheel", onWheel, { passive: false, signal });
      addEventListener("keydown", stopGlide, { signal });
      addEventListener("pointerdown", stopGlide, { signal });
    }

    /* ---------- Efek pointer ---------- */
    const ring: Spring = { x: 0, y: 0, tx: 0, ty: 0 };
    const moving = new Map<HTMLElement, Spring>();
    const springOf = (el: HTMLElement) => {
      let p = moving.get(el);
      if (!p) moving.set(el, (p = { x: 0, y: 0, tx: 0, ty: 0 }));
      return p;
    };
    const release = () => {
      for (const p of moving.values()) p.tx = p.ty = 0;
    };

    const pointer = { x: 0, y: 0, active: false };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      react(e.clientX, e.clientY, e.target instanceof Element ? e.target : null);
    };
    // Halaman bergeser di bawah mouse yang diam: hitung ulang apa yang sedang disentuh.
    let scrollCheck = 0;
    const onScrollUnderPointer = () => {
      if (!pointer.active || scrollCheck) return;
      scrollCheck = window.setTimeout(() => {
        scrollCheck = 0;
        if (pointer.active) react(pointer.x, pointer.y, document.elementFromPoint(pointer.x, pointer.y));
      }, 90);
    };

    const react = (x: number, y: number, target: Element | null) => {
      release();

      const button = target?.closest(".btn");
      for (const el of document.querySelectorAll<HTMLElement>(".btn")) {
        // Tombol di dalam kartu miring sudah ikut bergerak bersama kartunya.
        if (el.closest("[data-tilt]")) continue;
        const r = el.getBoundingClientRect();
        const now = moving.get(el);
        const dx = x - (r.left + r.width / 2 - (now?.x ?? 0));
        const dy = y - (r.top + r.height / 2 - (now?.y ?? 0));
        const near = Math.abs(dx) < r.width / 2 + MAGNET_RANGE && Math.abs(dy) < r.height / 2 + MAGNET_RANGE;
        // Hanya satu tombol yang ditarik: yang disentuh, atau yang dekat saat tidak menyentuh tombol lain.
        if (!near || (button && button !== el)) continue;
        const p = springOf(el);
        p.tx = clamp(dx * MAGNET_PULL, -16, 16);
        p.ty = clamp(dy * MAGNET_PULL, -12, 12);
      }

      const tilt = target?.closest<HTMLElement>("[data-tilt]");
      if (tilt) {
        const r = tilt.getBoundingClientRect();
        const p = springOf(tilt);
        p.tx = clamp((x - r.left) / r.width - 0.5, -0.5, 0.5) * 2 * TILT_DEGREES;
        p.ty = clamp((y - r.top) / r.height - 0.5, -0.5, 0.5) * -2 * TILT_DEGREES;
      }

      for (let el = target?.closest<HTMLElement>("[data-spotlight]"); el; el = el.parentElement?.closest<HTMLElement>("[data-spotlight]")) {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${x - r.left}px`);
        el.style.setProperty("--my", `${y - r.top}px`);
      }

      const cursor = cursorRef.current;
      if (cursor) {
        if (!html.hasAttribute("data-cursor")) {
          html.setAttribute("data-cursor", "");
          ring.x = x;
          ring.y = y;
        }
        ring.tx = x;
        ring.ty = y;
        if (dotRef.current) dotRef.current.style.translate = `${x}px ${y}px`;
        const label = button ? "" : (target?.closest<HTMLElement>("[data-cursor-label]")?.dataset.cursorLabel ?? "");
        cursor.dataset.state = label ? "label" : target?.closest("a, button, label, input, summary") ? "hot" : "";
        // Teks lama dibiarkan sampai cincin selesai mengecil.
        if (label && labelRef.current) labelRef.current.textContent = label;
      }
      wake();
    };
    const onLeave = () => {
      pointer.active = false;
      release();
      html.removeAttribute("data-cursor");
      wake();
    };
    if (mouse) {
      addEventListener("pointermove", onMove, { passive: true, signal });
      addEventListener("scroll", onScrollUnderPointer, { passive: true, signal });
      html.addEventListener("pointerleave", onLeave, { signal });
      addEventListener("pointerdown", () => cursorRef.current?.setAttribute("data-down", ""), { signal });
      addEventListener("pointerup", () => cursorRef.current?.removeAttribute("data-down"), { signal });
    }

    function paint(el: HTMLElement, p: Spring) {
      if (el.dataset.tilt !== undefined) {
        el.style.setProperty("--ry", `${p.x.toFixed(2)}deg`);
        el.style.setProperty("--rx", `${p.y.toFixed(2)}deg`);
      } else el.style.translate = p.x || p.y ? `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px` : "";
    }

    function frame(now: number) {
      const frames = clamp((now - last) / 16.7, 0.2, 4);
      last = now;
      let busy = false;
      // Ada yang lain menggulir halaman (tautan, scrollbar, papan ketik): jangan ditarik balik.
      if (glide && Math.abs(scrollY - glide.pos) > 3) glide = null;
      if (glide) {
        glide.pos += (glide.target - glide.pos) * (1 - 0.88 ** frames);
        const done = Math.abs(glide.target - glide.pos) < 0.5;
        scrollTo({ top: done ? glide.target : glide.pos, behavior: "instant" });
        if (done) glide = null;
        else busy = true;
      }
      if (step(ring, 0.2, frames)) busy = true;
      if (ringRef.current) ringRef.current.style.translate = `${ring.x}px ${ring.y}px`;
      for (const [el, p] of moving) {
        const active = step(p, 0.16, frames);
        paint(el, p);
        if (active) busy = true;
        else if (!p.tx && !p.ty) moving.delete(el);
      }
      raf = busy ? requestAnimationFrame(frame) : 0;
    }

    return () => {
      off.abort();
      cancelAnimationFrame(raf);
      clearTimeout(scrollCheck);
      html.removeAttribute("data-scrolled");
      html.removeAttribute("data-cursor");
      html.style.removeProperty("--scroll-progress");
      for (const el of moving.keys()) el.style.translate = "";
    };
  }, []);

  return (
    <div ref={cursorRef} className={s.cursor} aria-hidden="true">
      <span ref={ringRef} className={s.follow}>
        <span className={s.ring}>
          <span ref={labelRef} />
        </span>
      </span>
      <span ref={dotRef} className={s.follow}>
        <span className={s.dot} />
      </span>
    </div>
  );
}
