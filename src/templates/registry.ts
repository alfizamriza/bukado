import type { TemplateDefinition } from "./types";
import BenangRestu from "./benang-restu/Component";
import { benangRestuSpec } from "./benang-restu/spec";
import BenangRestuThumbnail from "./benang-restu/Thumbnail";
import BukuKenangan from "./buku-kenangan/Component";
import { bukuKenanganSpec } from "./buku-kenangan/spec";
import BukuKenanganThumbnail from "./buku-kenangan/Thumbnail";
import PhotoboothUltah from "./photobooth-ultah/Component";
import { photoboothUltahSpec } from "./photobooth-ultah/spec";
import PhotoboothUltahThumbnail from "./photobooth-ultah/Thumbnail";
import JanjiTahunBaru from "./janji-tahun-baru/Component";
import { janjiTahunBaruSpec } from "./janji-tahun-baru/spec";
import JanjiTahunBaruThumbnail from "./janji-tahun-baru/Thumbnail";
import JanjiSenja from "./janji-senja/Component";
import { janjiSenjaSpec } from "./janji-senja/spec";
import JanjiSenjaThumbnail from "./janji-senja/Thumbnail";
import KebunBunga from "./kebun-bunga/Component";
import { kebunBungaSpec } from "./kebun-bunga/spec";
import KebunBungaThumbnail from "./kebun-bunga/Thumbnail";
import KotakRindu from "./kotak-rindu/Component";
import { kotakRinduSpec } from "./kotak-rindu/spec";
import KotakRinduThumbnail from "./kotak-rindu/Thumbnail";
import KolamTenang from "./kolam-tenang/Component";
import { kolamTenangSpec } from "./kolam-tenang/spec";
import KolamTenangThumbnail from "./kolam-tenang/Thumbnail";
import MisiSiJaring from "./misi-si-jaring/Component";
import { misiSiJaringSpec } from "./misi-si-jaring/spec";
import MisiSiJaringThumbnail from "./misi-si-jaring/Thumbnail";
import TiupLilin from "./tiup-lilin/Component";
import { tiupLilinSpec } from "./tiup-lilin/spec";
import TiupLilinThumbnail from "./tiup-lilin/Thumbnail";

/*
 * Daftar semua template. Menambah template baru:
 *   1. buat folder src/templates/<kunci>/ berisi spec.ts, Component.tsx, Thumbnail.tsx
 *   2. tambahkan satu entri di bawah
 *   3. tambahkan baris di tabel templates dengan component_key = <kunci>
 * Editor tidak perlu diubah.
 */
const definitions: TemplateDefinition[] = [
  { ...janjiSenjaSpec, Component: JanjiSenja, Thumbnail: JanjiSenjaThumbnail },
  { ...tiupLilinSpec, Component: TiupLilin, Thumbnail: TiupLilinThumbnail },
  { ...kotakRinduSpec, Component: KotakRindu, Thumbnail: KotakRinduThumbnail },
  { ...kolamTenangSpec, Component: KolamTenang, Thumbnail: KolamTenangThumbnail },
  { ...bukuKenanganSpec, Component: BukuKenangan, Thumbnail: BukuKenanganThumbnail },
  { ...photoboothUltahSpec, Component: PhotoboothUltah, Thumbnail: PhotoboothUltahThumbnail },
  { ...janjiTahunBaruSpec, Component: JanjiTahunBaru, Thumbnail: JanjiTahunBaruThumbnail },
  { ...benangRestuSpec, Component: BenangRestu, Thumbnail: BenangRestuThumbnail },
  { ...kebunBungaSpec, Component: KebunBunga, Thumbnail: KebunBungaThumbnail },
  { ...misiSiJaringSpec, Component: MisiSiJaring, Thumbnail: MisiSiJaringThumbnail },
];

export const templateRegistry: ReadonlyMap<string, TemplateDefinition> = new Map(definitions.map((d) => [d.key, d]));

export function getTemplateDefinition(componentKey: string): TemplateDefinition | undefined {
  return templateRegistry.get(componentKey);
}
