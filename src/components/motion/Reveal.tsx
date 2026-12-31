"use client";

import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";

export type RevealVariant = "up" | "pop" | "drop" | "left" | "right" | "fade" | "tilt" | "grow";

const hidden: Record<RevealVariant, string> = {
  up: "translateY(56px)",
  pop: "scale(0.6)",
  drop: "translateY(-70px) rotate(-8deg)",
  left: "translateX(-70px)",
  right: "translateX(70px)",
  fade: "none",
  tilt: "translateY(120px) rotate(-10deg) scale(0.9)",
  /** Tumbuh dari bawah; pakai bersama transform-origin: bottom. */
  grow: "scaleY(0.05)",
};

/** Hook: true sekali saat elemen masuk viewport (lalu berhenti mengamati). */
export function useInView<T extends Element>(threshold = 0.2) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      const t = setTimeout(() => setInView(true), 0);
      return () => clearTimeout(t);
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -50px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return { ref, inView };
}

type RevealProps = {
  children: ReactNode;
  variant?: RevealVariant;
  delay?: number;
  /** Transform akhir (mis. rotate kartu miring). */
  rest?: string;
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
};

/**
 * Animasi muncul saat di-scroll. Konten tetap ada di HTML (SEO & tanpa JS);
 * animasi dimatikan oleh CSS global saat prefers-reduced-motion.
 */
export function Reveal({ children, variant = "up", delay = 0, rest = "none", as: Tag = "div", className, style }: RevealProps) {
  const { ref, inView } = useInView<HTMLElement>();
  return (
    <Tag
      ref={ref}
      className={className}
      data-reveal={inView ? "in" : "out"}
      style={{
        ...style,
        opacity: inView ? 1 : 0,
        transform: inView ? rest : `${hidden[variant]} ${rest === "none" ? "" : rest}`.trim(),
        transition: `opacity .7s ease ${delay}s, transform .8s cubic-bezier(.34,1.56,.64,1) ${delay}s`,
      }}
    >
      {children}
    </Tag>
  );
}
