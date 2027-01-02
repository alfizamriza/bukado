import { SPOTIFY_TRACK_ID } from "@/lib/spotify";
import type { Field, ListField, ScalarField, SectionValue, TemplateData, TemplateDefinition } from "./types";

/*
 * Helper data editor (murni). Menjaga bentuk data selalu sesuai skema,
 * walau data lama tersimpan sebelum skema template berubah.
 */

export function emptyScalar(field: ScalarField): string {
  if (field.type === "select" && field.required) return field.options[0]?.value ?? "";
  return "";
}

export function emptyItem(field: ListField): Record<string, string> {
  return Object.fromEntries(field.item.map((f) => [f.key, emptyScalar(f)]));
}

function normalizeScalar(field: ScalarField, raw: unknown): string {
  if (typeof raw !== "string") return emptyScalar(field);
  if (field.type === "select" && raw !== "" && !field.options.some((o) => o.value === raw)) return emptyScalar(field);
  return raw;
}

function normalizeField(field: Field, raw: unknown): unknown {
  if (field.type !== "list") return normalizeScalar(field, raw);
  const items = Array.isArray(raw) ? raw.slice(0, field.max) : [];
  return items.map((item) => {
    const obj = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
    return Object.fromEntries(field.item.map((f) => [f.key, normalizeScalar(f, obj[f.key])]));
  });
}

/** Paksa data mentah (dari DB) ke bentuk yang sesuai skema template. */
export function normalizeTemplateData(def: TemplateDefinition, raw: unknown): TemplateData {
  const data = raw && typeof raw === "object" ? (raw as Partial<TemplateData>) : {};
  const theme = data.theme && typeof data.theme === "object" ? data.theme : ({} as Partial<TemplateData["theme"]>);
  const rawSections = data.sections && typeof data.sections === "object" ? data.sections : {};

  const palette = def.theme.palettes.some((p) => p.id === theme.palette) ? theme.palette! : def.theme.palettes[0]!.id;
  const font = def.theme.fonts.some((f) => f.id === theme.font) ? theme.font! : def.theme.fonts[0]!.id;
  const music = def.music && typeof theme.music === "string" && theme.music.length <= 64 ? theme.music : null;
  const spotify = def.music && typeof theme.spotify === "string" && SPOTIFY_TRACK_ID.test(theme.spotify) ? theme.spotify : null;

  const sections: Record<string, SectionValue> = {};
  for (const section of def.schema.sections) {
    const rawSection = (rawSections as Record<string, unknown>)[section.id];
    const obj = rawSection && typeof rawSection === "object" ? (rawSection as Record<string, unknown>) : {};
    // Bagian yang ditambahkan ke template SETELAH data ini disimpan belum punya isi:
    // sembunyikan (bila boleh) agar kado lama tidak mendadak gagal validasi/terbit kosong.
    const addedLater = !rawSection && Object.keys(rawSections).length > 0;
    const value: SectionValue = { visible: section.toggleable ? !addedLater && obj.visible !== false : true };
    for (const field of section.fields) value[field.key] = normalizeField(field, obj[field.key]);
    sections[section.id] = value;
  }

  return { theme: { palette, font, music, spotify }, sections };
}

/** Semua URL gambar yang dipakai data (untuk pembersihan file yatim). */
export function collectImageUrls(def: TemplateDefinition, data: TemplateData): string[] {
  return collectUrls(def, data, "image");
}

/** Semua URL rekaman suara yang dipakai data. */
export function collectAudioUrls(def: TemplateDefinition, data: TemplateData): string[] {
  return collectUrls(def, data, "audio");
}

function collectUrls(def: TemplateDefinition, data: TemplateData, type: "image" | "audio"): string[] {
  const urls: string[] = [];
  for (const section of def.schema.sections) {
    const value = data.sections[section.id];
    if (!value) continue;
    for (const field of section.fields) {
      if (field.type === type) {
        const v = value[field.key];
        if (typeof v === "string" && v) urls.push(v);
      } else if (field.type === "list") {
        const keys = field.item.filter((f) => f.type === type).map((f) => f.key);
        if (!keys.length) continue;
        for (const item of (value[field.key] as Record<string, unknown>[] | undefined) ?? []) {
          for (const k of keys) {
            const v = item[k];
            if (typeof v === "string" && v) urls.push(v);
          }
        }
      }
    }
  }
  return urls;
}
