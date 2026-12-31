"use client";

import { useEffect, useRef, useState } from "react";
import { TickIcon } from "@/components/ui/TickIcon";
import { copyText } from "@/lib/copy-text";
import { toast } from "@/lib/toast";

export function CopyButton({ text, className = "btn btn-primary px-3 py-1.5 text-sm" }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      className={`copy-button ${className}`}
      data-copied={copied || undefined}
      onClick={async () => {
        if (!(await copyText(text))) {
          toast("Gagal menyalin. Tekan lama linknya untuk menyalin manual.", "error");
          return;
        }
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 2000);
      }}
    >
      {/* Dua label ditumpuk supaya lebar tombol tidak berubah. */}
      <span aria-hidden={copied}>Salin</span>
      <span aria-hidden={!copied}>
        {copied ? <TickIcon size={15} /> : null}
        Tersalin
      </span>
      <span className="sr-only" role="status">
        {copied ? "Link tersalin" : ""}
      </span>
    </button>
  );
}
