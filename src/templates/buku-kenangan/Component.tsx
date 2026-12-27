"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { DemoRibbon, MusicButton } from "../shared/parts";
import { list, section, str, themeStyle } from "../shared/helpers";
import type { TemplateFontKey, TemplateProps } from "../types";
import { BookViewer, type BookPage } from "./BookViewer";
import { Constellation } from "./Constellation";
import { MemoryMap, type Place } from "./MemoryMap";
import type { Ink } from "./pageArt";
import { Scenes, type Slide } from "./Scenes";
import { bukuKenanganSpec } from "./spec";
import { Starfield } from "./Starfield";
import { BK_CSS } from "./styles";

type Stage = "intro" | "rasi" | "adegan" | "main";

const FONT_VAR: Record<TemplateFontKey, string> = {
  caveat: "--tf-caveat",
  playfair: "--tf-playfair",
  nunito: "--tf-nunito",
  lora: "--tf-lora",
  fredoka: "--tf-fredoka",
  greatVibes: "--tf-great-vibes",
  outfit: "--tf-outfit",
};

/** Warna sampul buku per palet. */
const COVER: Record<string, string> = { angkasa: "#3a2f86", tosca: "#1f5e5b" };

export default function BukuKenangan({ data, mode, musicUrl }: TemplateProps) {
  const pembuka = section(data, "pembuka");
  const rasi = section(data, "rasi");
  const adegan = section(data, "adegan");
  const buku = section(data, "buku");
  const peta = section(data, "peta");
  const penutup = section(data, "penutup");

  const untuk = str(pembuka?.untuk) || "Kamu";
  const dari = str(pembuka?.dari);
  const words = useMemo(() => str(rasi?.kalimat).split(/\s+/).filter(Boolean).slice(0, 10), [rasi?.kalimat]);
  const slides = list<Slide>(adegan?.slide).filter((s) => str(s.teks));
  const hasRasi = !!rasi && words.length >= 2;
  const hasAdegan = !!adegan && slides.length > 0;

  // Editor (preview) langsung ke halaman utama agar perubahan terlihat.
  const [stage, setStage] = useState<Stage>(mode === "preview" ? "main" : "intro");
  const after = (s: Stage): Stage => {
    if (s === "intro") return hasRasi ? "rasi" : hasAdegan ? "adegan" : "main";
    if (s === "rasi") return hasAdegan ? "adegan" : "main";
    return "main";
  };

  const palette = bukuKenanganSpec.theme.palettes.find((p) => p.id === data.theme.palette) ?? bukuKenanganSpec.theme.palettes[0]!;
  const font = bukuKenanganSpec.theme.fonts.find((f) => f.id === data.theme.font) ?? bukuKenanganSpec.theme.fonts[0]!;
  const ink: Ink = {
    cover: COVER[palette.id] ?? "#3a2f86",
    coverInk: palette.colors.surface,
    paper: palette.colors.surface,
    ink: "#2b2433",
    accent: palette.colors.accent,
    primary: palette.colors.primary,
  };
  const fontVars = useMemo(() => ({ hand: FONT_VAR[font.heading], body: FONT_VAR[font.body] }), [font.heading, font.body]);
  const pages = list<BookPage>(buku?.halaman);
  const places = list<Place>(peta?.titik).filter((p) => str(p.nama));

  const style = { ...themeStyle(bukuKenanganSpec, data), "--bk-bottom": mode === "demo" ? "76px" : "0px" } as CSSProperties;

  return (
    <div className="bk" style={style}>
      <style>{BK_CSS}</style>
      {mode === "demo" ? <DemoRibbon /> : null}

      {stage === "intro" ? (
        <button type="button" className="bk-intro" onClick={() => setStage(after("intro"))}>
          <Starfield density={1.4} />
          <span className="bk-envelope" aria-hidden="true">
            <span className="flap" />
            <span className="seal">♥</span>
          </span>
          <span className="bk-kicker">untuk {untuk}</span>
          <span className="bk-intro-title">{str(pembuka?.salam) || "Ada sesuatu di langit malam ini…"}</span>
          <span className="bk-btn primary">Buka ✦</span>
        </button>
      ) : null}

      {stage === "rasi" ? <Constellation title={str(rasi?.judul)} words={words} from={dari} onDone={() => setStage(after("rasi"))} /> : null}

      {stage === "adegan" ? <Scenes slides={slides} onDone={() => setStage("main")} /> : null}

      {stage === "main" ? (
        <main className="bk-main">
          <div className="bk-main-sky" aria-hidden="true">
            <Starfield density={0.6} />
          </div>
          <header className="bk-hero">
            <p className="bk-kicker">kenangan kecil untuk {untuk}</p>
            <h1>{str(buku?.sampul) || "untukmu"}</h1>
            <nav className="bk-chapters" aria-label="Putar ulang">
              {hasRasi ? (
                <button type="button" onClick={() => setStage("rasi")}>
                  ✦ Rasi bintang
                </button>
              ) : null}
              {hasAdegan ? (
                <button type="button" onClick={() => setStage("adegan")}>
                  ☾ Cerita
                </button>
              ) : null}
            </nav>
          </header>

          {buku ? (
            <section className="bk-sec">
              <BookViewer
                title={str(buku.sampul) || "untukmu"}
                sub={str(buku.subjudul)}
                to={untuk}
                from={dari}
                opening={str(buku.pembuka)}
                closing={str(buku.penutup)}
                pages={pages}
                ink={ink}
                fontVars={fontVars}
              />
            </section>
          ) : null}

          {peta && places.length ? (
            <section className="bk-sec">
              <h2 className="bk-h2">{str(peta.judul) || "Tempat-tempat kita"}</h2>
              <MemoryMap places={places} />
            </section>
          ) : null}

          {penutup ? (
            <section className="bk-sec bk-end">
              <p className="bk-end-msg">{str(penutup.pesan)}</p>
              {str(penutup.ttd) ? <p className="bk-end-sign">— {str(penutup.ttd)}</p> : null}
              <button type="button" className="bk-btn ghost" onClick={() => setStage("intro")}>
                Ulangi dari awal
              </button>
            </section>
          ) : null}
        </main>
      ) : null}

      {stage !== "intro" ? <MusicButton src={musicUrl} spotify={data.theme.spotify} autoStart={mode !== "preview"} /> : null}
    </div>
  );
}
