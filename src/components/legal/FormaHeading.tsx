import type { CSSProperties, ReactNode } from "react";
import { FormaReveal } from "./FormaReveal";
import "./forma.css";

/** Memecah teks menjadi span per kata dengan indeks --word-i untuk animasi berurutan. */
function splitWords(text: string, start: number): { nodes: ReactNode[]; next: number } {
  let index = start;
  const nodes = text.split(/(\s+)/).map((word, i) =>
    word.trim() ? (
      <span key={i} className="fq-word" style={{ "--word-i": index++ } as CSSProperties}>
        {word}
      </span>
    ) : (
      word
    ),
  );
  return { nodes, next: index };
}

/**
 * Intro gaya Forma: eyebrow bertitik, judul dua baris yang muncul per kata
 * (baris kedua berwarna primary), dan paragraf pengantar.
 */
export function FormaHeading({ eyebrow, title, emphasis, lead }: { eyebrow: string; title: string; emphasis?: string; lead?: ReactNode }) {
  const first = splitWords(title, 0);
  const second = emphasis ? splitWords(emphasis, first.next) : null;
  return (
    <>
      <FormaReveal>
        <p className="fq-eyebrow">{eyebrow}</p>
      </FormaReveal>
      <FormaReveal as="h1" split threshold={0.2} className="fq-title">
        {first.nodes}
        {second ? (
          <>
            <br />
            <em>{second.nodes}</em>
          </>
        ) : null}
      </FormaReveal>
      {lead ? (
        <FormaReveal>
          <p className="fq-lead">{lead}</p>
        </FormaReveal>
      ) : null}
    </>
  );
}
