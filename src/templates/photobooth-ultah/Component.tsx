"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { BookViewer, type BookPage } from "../buku-kenangan/BookViewer";
import type { Ink } from "../buku-kenangan/pageArt";
import { BK_CSS } from "../buku-kenangan/styles";
import { DemoRibbon, MusicButton } from "../shared/parts";
import { list, section, str, themeStyle } from "../shared/helpers";
import type { TemplateFontKey, TemplateProps } from "../types";
import { Booth } from "./booth/Booth";
import { Cassette } from "./Cassette";
import { FlowerBurst, StarField } from "./Decor";
import { MemoryReel, type ReelItem } from "./MemoryReel";
import { Letter } from "./Letter";
import { PinLock } from "./PinLock";
import { photoboothUltahSpec } from "./spec";
import { PB_CSS } from "./styles";
import { WorldMap, type Place } from "./WorldMap";

type Stage = "pin" | "kaset" | "peta" | "roda" | "buku" | "booth" | "surat";

const FONT_VAR: Record<TemplateFontKey, string> = {
  caveat: "--tf-caveat",
  playfair: "--tf-playfair",
  nunito: "--tf-nunito",
  lora: "--tf-lora",
  fredoka: "--tf-fredoka",
  greatVibes: "--tf-great-vibes",
  outfit: "--tf-outfit",
};

const STAGE_LABEL: Record<Stage, string> = { pin: "PIN", kaset: "Kaset", peta: "Peta", roda: "Roda", buku: "Buku", booth: "Photobooth", surat: "Surat" };

export default function PhotoboothUltah({ data, mode, musicUrl, giftSlug }: TemplateProps) {
  const pembuka = section(data, "pembuka");
  const kaset = section(data, "kaset");
  const peta = section(data, "peta");
  const roda = section(data, "roda");
  const buku = section(data, "buku");
  const booth = section(data, "photobooth");
  const surat = section(data, "surat");

  const untuk = str(pembuka?.untuk) || "Kamu";
  const dari = str(pembuka?.dari);
  const pin = str(pembuka?.pin);
  const places = list<Place>(peta?.titik).filter((p) => str(p.nama) || str(p.koordinat));
  const pages = list<BookPage>(buku?.halaman);
  const reel = list<ReelItem>(roda?.foto).slice(0, 12);

  // Urutan tahap yang aktif (bagian yang disembunyikan pengirim dilewati).
  const stages: Stage[] = [
    ...(kaset ? (["kaset"] as const) : []),
    ...(peta && places.length ? (["peta"] as const) : []),
    ...(roda && reel.length ? (["roda"] as const) : []),
    ...(buku ? (["buku"] as const) : []),
    "booth",
    "surat",
  ];

  // Editor (preview) melewati PIN agar perubahan langsung terlihat.
  const [stage, setStage] = useState<Stage>(mode === "preview" || !/^\d{4,6}$/.test(pin) ? stages[0]! : "pin");
  const current = stage === "pin" || stages.includes(stage) ? stage : stages[0]!;
  const next = () => {
    const i = stages.indexOf(current as Stage);
    setStage(stages[Math.min(i + 1, stages.length - 1)]!);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const palette = photoboothUltahSpec.theme.palettes.find((p) => p.id === data.theme.palette) ?? photoboothUltahSpec.theme.palettes[0]!;
  const font = photoboothUltahSpec.theme.fonts.find((f) => f.id === data.theme.font) ?? photoboothUltahSpec.theme.fonts[0]!;
  const fontVars = useMemo(() => ({ hand: FONT_VAR[font.heading], body: FONT_VAR[font.body] }), [font.heading, font.body]);
  const ink: Ink = {
    cover: palette.colors.bg,
    coverInk: palette.colors.primary,
    paper: palette.colors.surface,
    ink: "#1a1414",
    accent: palette.colors.accent,
    primary: palette.colors.primary,
  };
  const senderPhotos = useMemo(() => [str(booth?.foto1), str(booth?.foto2)], [booth?.foto1, booth?.foto2]);

  const style = { ...themeStyle(photoboothUltahSpec, data), "--pb-bottom": mode === "demo" ? "76px" : "0px" } as CSSProperties;

  return (
    <div className="pb" style={style}>
      <style>{PB_CSS}</style>
      <StarField />
      {mode === "demo" ? <DemoRibbon /> : null}
      {current !== "pin" ? <FlowerBurst key={`burst-${current}`} /> : null}

      {current !== "pin" ? (
        <nav className="pb-steps" aria-label="Bagian kado">
          {stages.map((s) => (
            <button key={s} type="button" className={s === current ? "on" : ""} aria-label={STAGE_LABEL[s]} aria-current={s === current ? "step" : undefined} onClick={() => setStage(s)} />
          ))}
        </nav>
      ) : null}

      {current === "pin" ? <PinLock pin={pin} hint={str(pembuka?.petunjuk)} to={untuk} demo={mode === "demo"} onUnlock={() => setStage(stages[0]!)} /> : null}

      {/* Konten tiap tahap masuk dengan gerak "menari"; key memicu ulang animasi. */}
      <div key={`stage-${current}`} className={current === "pin" ? undefined : "pb-dance"}>
      {current === "kaset" ? <Cassette label={str(kaset?.label) || "lagu favorit kita"} title={str(kaset?.judul)} artist={str(kaset?.penyanyi)} onNext={next} /> : null}

      {current === "peta" ? <WorldMap title={str(peta?.judul)} places={places} onNext={next} /> : null}

      {current === "roda" ? (
        <MemoryReel
          label={str(roda?.label)}
          title={str(roda?.judul)}
          month={str(roda?.bulan)}
          top={str(roda?.atas)}
          bottom={str(roda?.bawah)}
          items={reel}
          onNext={next}
        />
      ) : null}

      {current === "buku" && buku ? (
        <div className="pb-stage">
          {/* Gaya BookViewer (.bk-*) dipinjam dari template Buku Kenangan. */}
          <style>{BK_CSS}</style>
          <div className="pb-book">
            <h2 className="pb-title">{str(buku.sampul) || "happy birthday"}</h2>
            <BookViewer
              title={str(buku.sampul) || "happy birthday"}
              sub={str(buku.subjudul)}
              to={untuk}
              from={dari}
              opening={str(buku.pembuka)}
              closing={str(buku.penutup)}
              pages={pages}
              ink={ink}
              fontVars={fontVars}
            />
            <button type="button" className="pb-btn" onClick={next}>
              Lanjut ▸
            </button>
          </div>
        </div>
      ) : null}

      {current === "booth" ? (
        <Booth
          senderPhotos={senderPhotos}
          title={str(booth?.judul) || `happy birthday, ${untuk.toLowerCase()}!`}
          date={str(booth?.tanggal)}
          to={untuk}
          from={dari}
          fontVars={fontVars}
          mode={mode}
          giftSlug={giftSlug}
          onNext={next}
        />
      ) : null}

      {current === "surat" ? <Letter text={str(surat?.isi)} sign={str(surat?.ttd) || dari} onReplay={() => setStage(stages[0]!)} /> : null}
      </div>

      {current !== "pin" ? <MusicButton src={musicUrl} spotify={data.theme.spotify} autoStart={mode !== "preview"} /> : null}
    </div>
  );
}
