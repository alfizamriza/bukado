"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { TickIcon } from "@/components/ui/TickIcon";
import { dismissToast, getToasts, holdToasts, resumeToasts, subscribeToasts, type ToastItem } from "@/lib/toast";

const EMPTY: readonly ToastItem[] = [];

/** Tempat toast tampil. Memakai popover supaya tetap terlihat di atas <dialog> modal. */
export function Toaster() {
  const items = useSyncExternalStore(subscribeToasts, getToasts, () => EMPTY);
  const ref = useRef<HTMLDivElement>(null);
  const newest = items.at(-1)?.id;

  useEffect(() => {
    const el = ref.current;
    if (!el?.showPopover) return;
    const open = el.matches(":popover-open");
    // Dialog yang dibuka belakangan menutupi popover: buka ulang supaya kembali paling atas.
    if (open && newest !== undefined && document.querySelector("dialog:modal")) el.hidePopover();
    if (!el.matches(":popover-open")) el.showPopover();
  }, [newest]);

  return (
    <div ref={ref} popover="manual" className="toaster" onMouseEnter={holdToasts} onMouseLeave={resumeToasts}>
      {items.map((t) => (
        <div key={t.id} role={t.tone === "error" ? "alert" : "status"} className="toast" data-tone={t.tone} data-leaving={t.leaving || undefined}>
          <span className="toast-mark" aria-hidden="true">
            {t.tone === "success" ? <TickIcon size={16} /> : t.tone === "error" ? "!" : "i"}
          </span>
          <p>{t.message}</p>
          <button type="button" aria-label="Tutup pesan" onClick={() => dismissToast(t.id)}>
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
