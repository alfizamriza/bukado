"use client";

import "./threeui/threeui-subset.css";
import { useCallback, useMemo, useState, type CSSProperties } from "react";
import { DemoRibbon, MusicButton } from "../shared/parts";
import { list, section, str, themeStyle } from "../shared/helpers";
import type { TemplateProps } from "../types";
import { janjiTahunBaruSpec } from "./spec";
import { ClosingStage, LetterSign, Opening, PortalStage, ShelfStage, TempleStage, WishStage, type ShelfMonth } from "./stages";
import { JT_CSS } from "./styles";

type Stage = "buka" | "surat" | "kuil" | "rak" | "portal" | "harapan" | "selesai";
const STAGES: Stage[] = ["buka", "surat", "kuil", "rak", "portal", "harapan", "selesai"];
const STAGE_LABEL: Record<Stage, string> = {
  buka: "Pembuka",
  surat: "Surat",
  kuil: "Kuil",
  rak: "Rak buku",
  portal: "Portal",
  harapan: "Harapan",
  selesai: "Penutup",
};

type MonthItem = { bulan?: string; judul?: string; cerita?: string; foto1?: string; foto2?: string; foto3?: string };

export default function JanjiTahunBaru({ data, mode, musicUrl, giftSlug }: TemplateProps) {
  const pembuka = section(data, "pembuka");
  const surat = section(data, "surat");
  const moment = section(data, "moment");
  const buku = section(data, "buku");
  const penutup = section(data, "penutup");

  const untuk = str(pembuka?.untuk) || "Kamu";
  const dari = str(pembuka?.dari);
  const senderName = str(surat?.nama) || dari;
  const senderSign = str(surat?.ttd);

  const months = useMemo<ShelfMonth[]>(
    () =>
      list<MonthItem>(buku?.bulan)
        .filter((m) => /^(?:[1-9]|1[0-2])$/.test(str(m.bulan)))
        .map((m) => ({
          month: Number(m.bulan),
          title: str(m.judul),
          story: str(m.cerita),
          photos: [str(m.foto1), str(m.foto2), str(m.foto3)].filter(Boolean),
        })),
    [buku?.bulan],
  );

  const [stage, setStage] = useState<Stage>("buka");
  const [receiverSign, setReceiverSign] = useState("");
  const [wish, setWish] = useState("");
  const go = useCallback((s: Stage) => {
    setStage(s);
    window.scrollTo({ top: 0 });
  }, []);
  const toHarapan = useCallback(() => go("harapan"), [go]);

  const style = { ...themeStyle(janjiTahunBaruSpec, data), "--jt-bottom": mode === "demo" ? "76px" : "0px" } as CSSProperties;

  return (
    <div className="jt" style={style}>
      <style>{JT_CSS}</style>
      {mode === "demo" ? <DemoRibbon /> : null}

      {mode === "preview" ? (
        <nav className="jt-steps" aria-label="Bagian kado">
          {STAGES.map((s) => (
            <button key={s} type="button" className={s === stage ? "on" : ""} aria-label={STAGE_LABEL[s]} title={STAGE_LABEL[s]} aria-current={s === stage ? "step" : undefined} onClick={() => go(s)} />
          ))}
        </nav>
      ) : null}

      {stage === "buka" ? <Opening to={untuk} title={str(pembuka?.judul) || "Happy New Year 2027"} onNext={() => go("surat")} /> : null}

      {stage === "surat" ? (
        <LetterSign
          text={str(surat?.isi)}
          question={str(surat?.pertanyaan) || "Apakah kamu siap untuk melanjutkan sejarah baru berdua?"}
          senderSign={senderSign}
          senderName={senderName}
          to={untuk}
          mode={mode}
          giftSlug={giftSlug}
          onSigned={(url) => {
            setReceiverSign(url);
            go("kuil");
          }}
        />
      ) : null}

      {stage === "kuil" ? <TempleStage question={str(moment?.pertanyaan) || "Apakah kamu melihat moment kita?"} onSee={() => go(months.length ? "rak" : "portal")} /> : null}

      {stage === "rak" ? (
        <ShelfStage
          months={months}
          header={str(moment?.judul) || "Moment kita"}
          subheader={str(moment?.subjudul) || "Setahun kita, bulan demi bulan"}
          year={str(moment?.tahun) || "2026"}
          footer={`untuk ${untuk}`}
          onNext={() => go("portal")}
        />
      ) : null}

      {stage === "portal" ? <PortalStage label={str(penutup?.tombol) || "Mari menjelajah 2027 bersama"} onGo={toHarapan} /> : null}

      {stage === "harapan" ? (
        <WishStage
          prompt={str(penutup?.petunjuk) || "Tulis harapanmu untuk 2027"}
          mode={mode}
          giftSlug={giftSlug}
          onSent={(w) => {
            setWish(w);
            go("selesai");
          }}
        />
      ) : null}

      {stage === "selesai" ? (
        <ClosingStage
          senderSign={senderSign}
          senderName={senderName || "Pengirim"}
          receiverSign={receiverSign}
          to={untuk}
          wish={wish}
          message={str(penutup?.penutup) || "Sampai jumpa di setiap hari 2027, bersama."}
          onReplay={() => go("buka")}
        />
      ) : null}

      {/* Musik mulai pada ketukan pertama tamu, yaitu tombol "Buka". */}
      <MusicButton src={musicUrl} spotify={data.theme.spotify} autoStart={mode !== "preview"} />
    </div>
  );
}
