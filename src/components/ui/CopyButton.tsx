"use client";

import { useState } from "react";

export function CopyButton({ text, className = "btn btn-primary px-3 py-1.5 text-sm" }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        await navigator.clipboard.writeText(text).catch(() => undefined);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? "Tersalin ✓" : "Salin"}
    </button>
  );
}
