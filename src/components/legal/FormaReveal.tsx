"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Menambahkan kelas `visible` saat elemen masuk viewport (sekali saja), seperti
 * IntersectionObserver di source ThreeUI SectionFormaAiFaq. Keadaan awal yang
 * tersembunyi diatur CSS di forma.css hanya bila JavaScript aktif.
 */
export function FormaReveal({
  as: Tag = "div",
  className,
  split = false,
  threshold = 0.08,
  children,
}: {
  as?: "div" | "h1" | "h2";
  className?: string;
  /** Judul yang dianimasikan per kata (anak berisi span .fq-word). */
  split?: boolean;
  threshold?: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!("IntersectionObserver" in window)) {
      el.classList.add("visible");
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
            observer.unobserve(e.target);
          }
        }),
      { threshold },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return (
    <Tag
      ref={ref as never}
      className={`${split ? "fq-split" : ""} ${className ?? ""}`.trim() || undefined}
      {...(split ? {} : { "data-fq-reveal": "" })}
    >
      {children}
    </Tag>
  );
}
