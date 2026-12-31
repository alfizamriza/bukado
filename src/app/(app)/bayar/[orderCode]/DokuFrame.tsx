"use client";

import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/Skeleton";

/**
 * Form DOKU Checkout di dalam halaman bayar kita. Sama dengan yang dilakukan
 * jokul-checkout-1.0.0.js (iframe + `view=iframe` + pesan `closeJokul`), tetapi
 * tanpa memuat skrip pihak ketiga dan tanpa modal.
 */
export function DokuFrame({ paymentUrl }: { paymentUrl: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(true);

  // Tombol tutup di form DOKU mengirim pesan ini. Hanya dari iframe kita sendiri.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      if ((e.data as { func?: unknown } | null)?.func === "closeJokul") {
        setOpen(false);
        setLoaded(false);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  if (!open) {
    return (
      <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
        Bayar sekarang
      </button>
    );
  }

  const src = `${paymentUrl}${paymentUrl.includes("?") ? "&" : "?"}view=iframe`;

  return (
    <div className="relative h-[44rem] max-h-[90dvh] w-full overflow-hidden bg-white sm:rounded-2xl">
      {loaded ? null : <Skeleton className="absolute inset-0 rounded-none sm:rounded-2xl" />}
      <iframe
        ref={frame}
        src={src}
        title="Form pembayaran DOKU"
        allow="payment; clipboard-write"
        onLoad={() => setLoaded(true)}
        className="relative h-full w-full border-0"
      />
    </div>
  );
}
