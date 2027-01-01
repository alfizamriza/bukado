import { parseSpotifyEntity, type SpotifyEntity } from "@/lib/spotify";
import { list, section, str } from "../shared/helpers";
import type { RenderMode, TemplateData } from "../types";
import { asset, SAMPLE_COUPLE, SAMPLE_PHOTOS } from "./assets";
import { resolveStems, type Stem } from "./bouquet";
import { STOP_ORDER, type StopKind } from "./layout";

/* Data editor → isi kebun. Bagian yang kosong atau disembunyikan tidak punya pemberhentian. */

export type PhotoItem = { src: string; caption: string };
export type Song = { title: string; artist: string; entity: SpotifyEntity | null };

export type Content = {
  to: string;
  from: string;
  line: string;
  letter: { title: string; text: string; sign: string } | null;
  bouquet: { title: string; stems: Stem[]; ribbon: string; note: string } | null;
  photos: { title: string; items: PhotoItem[] } | null;
  voice: { title: string; src: string; note: string } | null;
  playlist: { title: string; note: string; entity: SpotifyEntity | null; songs: Song[] } | null;
  ending: { photo: string; text: string };
  stops: StopKind[];
};

export function readContent(data: TemplateData, mode: RenderMode): Content {
  // Kado yang tayang tidak pernah memakai foto atau suara contoh.
  const sample = mode !== "live";
  const open = section(data, "pembuka");
  const surat = section(data, "surat");
  const buket = section(data, "buket");
  const foto = section(data, "foto");
  const suara = section(data, "suara");
  const lagu = section(data, "playlist");
  const tutup = section(data, "penutup");

  const items = list<{ gambar?: unknown; keterangan?: unknown }>(foto?.daftar)
    .map((f, i) => ({ src: str(f.gambar) || (sample ? SAMPLE_PHOTOS[i % SAMPLE_PHOTOS.length]! : ""), caption: str(f.keterangan) }))
    .filter((f) => f.src);
  const voiceSrc = str(suara?.rekaman) || (sample ? asset("contoh-suara").replace(".webp", ".wav") : "");
  const songs = list<{ judul?: unknown; penyanyi?: unknown; link?: unknown }>(lagu?.lagu)
    .map((l) => ({ title: str(l.judul).trim(), artist: str(l.penyanyi), entity: parseSpotifyEntity(str(l.link)) }))
    .filter((l) => l.title);
  const entity = parseSpotifyEntity(str(lagu?.link)) ?? songs.find((s) => s.entity)?.entity ?? null;

  const content: Omit<Content, "stops"> = {
    to: str(open?.untuk) || "Kamu",
    from: str(open?.dari),
    line: str(open?.kalimat),
    letter: surat && str(surat.isi).trim() ? { title: str(surat.judul) || "Surat untukmu", text: str(surat.isi).trim(), sign: str(surat.ttd) } : null,
    bouquet: buket ? { title: str(buket.judul) || "Buket untukmu", stems: resolveStems(str(buket.pilihan), list(buket.tangkai)), ribbon: str(buket.pita), note: str(buket.kartu) } : null,
    photos: foto && items.length ? { title: str(foto.judul) || "Foto kita", items } : null,
    voice: suara && voiceSrc ? { title: str(suara.judul) || "Pesan suara", src: voiceSrc, note: str(suara.catatan) } : null,
    playlist: lagu && (entity || songs.length) ? { title: str(lagu.judul) || "Lagu-lagu untukmu", note: str(lagu.pesan), entity, songs } : null,
    ending: { photo: str(tutup?.foto) || (sample ? SAMPLE_COUPLE : ""), text: str(tutup?.pesan) },
  };
  const has: Record<StopKind, unknown> = { surat: content.letter, buket: content.bouquet, foto: content.photos, suara: content.voice, playlist: content.playlist };
  return { ...content, stops: STOP_ORDER.filter((k) => has[k]) };
}

export const stopTitle = (c: Content, kind: StopKind): string =>
  ({ surat: c.letter?.title, buket: c.bouquet?.title, foto: c.photos?.title, suara: c.voice?.title, playlist: c.playlist?.title })[kind] ?? "";
