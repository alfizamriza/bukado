"use client";

import { asset } from "./assets";
import { stopTitle, type Content } from "./content";
import type { StopKind } from "./layout";

const PICTURE: Record<StopKind, string> = { surat: asset("surat"), buket: "", foto: "", suara: asset("mikrofon"), playlist: asset("piringan") };
const BUTTON: Record<StopKind, string> = { surat: "Baca surat", buket: "Lihat buket", foto: "Lihat semua foto", suara: "Dengarkan", playlist: "Buka playlist" };

/** Kebun tanpa 3D: untuk perangkat tanpa WebGL dan pengguna yang mengurangi gerak. */
export function Simple({ content, bouquet, onOpen }: { content: Content; bouquet: string | null; onOpen: (k: StopKind) => void }) {
  return (
    <div className="kb-simple">
      <section className="kb-simple-top">
        <div>
          <h1>untuk {content.to}</h1>
          {content.line ? <p>{content.line}</p> : null}
        </div>
      </section>
      {content.stops.map((k) => {
        const src = k === "buket" ? bouquet : k === "foto" ? content.photos?.items[0]?.src : PICTURE[k];
        return (
          <section key={k} className="kb-simple-stop">
            <div className={k === "foto" ? "kb-pola" : "kb-simple-art"}>
              {/* eslint-disable-next-line @next/next/no-img-element -- hiasan statis & foto milik pembuat */}
              {src ? <img src={src} alt="" loading="lazy" /> : null}
            </div>
            <h2>{stopTitle(content, k)}</h2>
            <button type="button" className="kb-go" onClick={() => onOpen(k)}>
              {BUTTON[k]}
            </button>
          </section>
        );
      })}
      <section className="kb-simple-end">
        {content.ending.photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- foto milik pembuat
          <img src={content.ending.photo} alt="Foto berdua" loading="lazy" />
        ) : null}
        <p>{content.ending.text}</p>
        {content.from ? <span>— {content.from}</span> : null}
      </section>
    </div>
  );
}
