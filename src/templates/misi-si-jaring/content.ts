import { list, section, str } from "../shared/helpers";
import type { RenderMode, TemplateData } from "../types";

/* Data editor → isi permainan, urutan langkah, dan aturan kuis (murni, bisa dites). */

export const asset = (name: string) => `/misi-si-jaring/${name}.webp`;
const SAMPLE_PHOTOS = [1, 2, 3, 4, 5].map((n) => `/kebun-bunga/contoh-${n}.webp`);

export type Step = "buka" | "kotak" | "kuis" | "lilin" | "lorong" | "ucapan" | "undangan" | "akhir";
export type Memory = { src: string; title: string; story: string };

export type Content = {
  to: string;
  from: string;
  line: string;
  box: { photo: string; name: string; hint: string; found: string } | null;
  quiz: { question: string; birthday: string; unknown: string; right: string; candles: number } | null;
  memories: Memory[];
  wish: { title: string; text: string };
  dinner: { title: string; when: string; place: string; map: string; note: string; agree: string } | null;
  steps: Step[];
};

export const SHARDS = 5;

export function readContent(data: TemplateData, mode: RenderMode): Content {
  // Kado yang tayang tidak pernah memakai gambar contoh.
  const sample = mode !== "live";
  const open = section(data, "pembuka");
  const kotak = section(data, "kotak");
  const kuis = section(data, "kuis");
  const lorong = section(data, "lorong");
  const ucapan = section(data, "ucapan");
  const makan = section(data, "undangan");

  const memories = list<{ gambar?: unknown; judul?: unknown; cerita?: unknown }>(lorong?.foto)
    .map((f, i) => ({ src: str(f.gambar) || (sample ? SAMPLE_PHOTOS[i % SAMPLE_PHOTOS.length]! : ""), title: str(f.judul), story: str(f.cerita) }))
    .filter((f) => f.src);
  const photo = str(kotak?.foto) || (sample ? asset("contoh-liontin") : "");
  const candles = Math.trunc(Number(str(kuis?.lilin)));

  const content: Omit<Content, "steps"> = {
    to: str(open?.untuk) || "Kamu",
    from: str(open?.dari),
    line: str(open?.kalimat),
    box: kotak && photo ? { photo, name: str(kotak.nama) || "benda ini", hint: str(kotak.petunjuk) || "Coba singkirkan perkakas di bagian tengah.", found: str(kotak.pesan) } : null,
    quiz: kuis
      ? {
          question: str(kuis.pertanyaan) || "Kamu tahu hari ini hari apa?",
          birthday: str(kuis.balasUltah) || "Betul juga, tapi aku nanya nama harinya!",
          unknown: str(kuis.balasGakTahu) || "Coba intip kalender dulu.",
          right: str(kuis.balasBenar) || "Hahaha! Betul.",
          candles: candles >= 1 && candles <= 9 ? candles : 5,
        }
      : null,
    memories,
    wish: { title: str(ucapan?.judul) || "Selamat ulang tahun", text: str(ucapan?.pesan) },
    dinner: makan ? { title: str(makan.judul), when: str(makan.waktu), place: str(makan.tempat), map: str(makan.peta), note: str(makan.catatan), agree: str(makan.setuju) || "Aku setuju datang." } : null,
  };
  const steps: Step[] = ["buka"];
  if (content.box) steps.push("kotak");
  if (content.quiz) steps.push("kuis", "lilin");
  if (memories.length) steps.push("lorong");
  steps.push("ucapan");
  if (content.dinner) steps.push("undangan");
  steps.push("akhir");
  return { ...content, steps };
}

/** Misi yang tampil sebagai titik di peta. */
export const missionNames = (c: Content): string[] =>
  [c.box && "Kotak perkakas", c.quiz && "Kuis dan lilin", c.memories.length > 0 && "Lorong waktu", c.dinner && "Makan malam"].filter((n): n is string => Boolean(n));

const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export type Answer = "hari" | "ultah" | "gaktahu";

/** Pilihan kuis. Yang benar adalah nama hari menurut jam perangkat penerima. */
export const quizOptions = (now: Date): { id: Answer; label: string }[] => [
  { id: "hari", label: `Hari ${DAYS[now.getDay()]!}` },
  { id: "ultah", label: "Hari ulang tahunku!" },
  { id: "gaktahu", label: "Gak tahu" },
];

export const reply = (quiz: NonNullable<Content["quiz"]>, a: Answer): string => (a === "hari" ? quiz.right : a === "ultah" ? quiz.birthday : quiz.unknown);
