"use client";

import { useEffect, useState } from "react";
import { useInView } from "@/components/motion/Reveal";

/**
 * Efek scroll beranda: bilah progres, parallax properti hero, tutup kado
 * terbuka, tablet mengecil, dan pita yang tergambar. Menggerakkan elemen
 * bertanda data-* yang dirender server. Mati saat prefers-reduced-motion
 * (kecuali bilah progres).
 */
export function HomeEffects({ progressClass }: { progressClass: string }) {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const progress = document.querySelector<HTMLElement>("[data-progress]");
    const lid = document.querySelector<SVGGElement>("[data-lid]");
    const hearts = document.querySelector<SVGGElement>("[data-hearts]");
    const device = document.querySelector<HTMLElement>("[data-device]");
    const ribbon = document.querySelector<SVGPathElement>("[data-ribbon]");
    const pars = [...document.querySelectorAll<HTMLElement | SVGElement>("[data-parallax]")];
    const len = ribbon?.getTotalLength() ?? 0;
    if (ribbon && !reduce) ribbon.style.strokeDasharray = String(len);

    let ticking = false;
    const frame = () => {
      ticking = false;
      const y = window.scrollY;
      const h = window.innerHeight;
      const docH = document.documentElement.scrollHeight - h;
      if (progress) progress.style.transform = `scaleX(${docH > 0 ? y / docH : 0})`;
      if (reduce) return;
      const p = Math.min(y / (h * 0.6), 1);
      for (const el of pars) el.style.translate = `0 ${y * Number(el.dataset.parallax)}px`;
      if (lid) lid.style.transform = `translate(${-30 * p}px, ${-70 * p}px) rotate(${-24 * p}deg)`;
      if (hearts) {
        hearts.setAttribute("opacity", String(Math.max(0, (p - 0.3) / 0.7)));
        hearts.style.transform = `translateY(${-40 * p}px)`;
      }
      if (device) device.style.transform = `scale(${1 - 0.06 * p}) translateY(${20 * p}px)`;
      if (ribbon) ribbon.style.strokeDashoffset = String(len * (1 - Math.min(1, 0.35 + p)));
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(frame);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", frame);
    frame();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", frame);
    };
  }, []);

  return <div className={progressClass} data-progress="" aria-hidden="true" />;
}

/** Angka yang menghitung naik saat terlihat. */
export function CountUp({ to, className }: { to: number; className?: string }) {
  const { ref, inView } = useInView<HTMLSpanElement>(0.5);
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let v = reduce ? to - 1 : 0;
    const id = setInterval(() => {
      v = Math.min(v + 1, to);
      setValue(v);
      if (v >= to) clearInterval(id);
    }, 120);
    return () => clearInterval(id);
  }, [inView, to]);
  return (
    <span ref={ref} className={className}>
      {inView ? value : to}
    </span>
  );
}
