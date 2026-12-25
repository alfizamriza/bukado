import type { CSSProperties } from "react";
import { fontFamily } from "../fonts";
import type { Palette, SectionValue, TemplateData, TemplateDefinition } from "../types";

/** Ambil nilai bagian; bagian yang tidak ada dianggap tersembunyi. */
export function section<T extends Record<string, unknown>>(data: TemplateData, id: string): (SectionValue & T) | null {
  const value = data.sections[id];
  if (!value || !value.visible) return null;
  return value as SectionValue & T;
}

export function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function list<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

/** CSS variable tema (warna + font) untuk akar template. */
export function themeStyle(def: Pick<TemplateDefinition, "theme">, data: TemplateData): CSSProperties {
  const palette: Palette = def.theme.palettes.find((p) => p.id === data.theme.palette) ?? def.theme.palettes[0]!;
  const font = def.theme.fonts.find((f) => f.id === data.theme.font) ?? def.theme.fonts[0]!;
  return {
    "--t-bg": palette.colors.bg,
    "--t-surface": palette.colors.surface,
    "--t-primary": palette.colors.primary,
    "--t-accent": palette.colors.accent,
    "--t-text": palette.colors.text,
    "--t-muted": palette.colors.muted,
    "--t-heading": fontFamily[font.heading],
    "--t-body": fontFamily[font.body],
    background: palette.colors.bg,
    color: palette.colors.text,
    fontFamily: fontFamily[font.body],
  } as CSSProperties;
}

const TZ = "Asia/Jakarta";

/** "Sabtu, 14 Februari 2027" dari "2027-02-14". */
export function formatDateId(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}/.test(isoDate)) return "";
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  const date = new Date(Date.UTC(y!, m! - 1, d!, 5)); // 12:00 WIB, aman dari geser hari
  return new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: TZ }).format(date);
}

/** "08.00 WIB" dari "08:00". */
export function formatTimeId(time: string): string {
  return /^\d{2}:\d{2}$/.test(time) ? `${time.replace(":", ".")} WIB` : "";
}

/** Waktu target hitung mundur (ISO lokal WIB → epoch ms). */
export function wibToEpoch(value: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(value);
  if (!m) return null;
  const [, y, mo, d, h = "00", mi = "00"] = m;
  return Date.UTC(+y!, +mo! - 1, +d!, +h - 7, +mi);
}
