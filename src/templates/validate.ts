import { z } from "zod";
import { parseCoords } from "@/lib/coords";
import { SPOTIFY_TRACK_ID } from "@/lib/spotify";
import type { Field, ScalarField, TemplateDefinition } from "./types";

/*
 * Validator data template yang DITURUNKAN dari skema. Dipakai di klien (editor)
 * dan di server (autosave & publish), jadi aturan cukup ditulis sekali di skema.
 */

const HEX = /^#[0-9a-fA-F]{6}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATETIME = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/;

const TEXT_DEFAULT_MAX = 120;
const TEXTAREA_DEFAULT_MAX = 2000;

/** URL http(s) saja — mencegah `javascript:` dan sejenisnya. */
const httpUrl = z
  .string()
  .max(2000)
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === "https:" || u.protocol === "http:";
    } catch {
      return false;
    }
  }, "URL harus diawali http:// atau https://");

export type ValidateOptions = {
  /**
   * Mode draf (autosave): field wajib & jumlah minimum list belum dipaksa,
   * tipe/format/panjang tetap dicek. Publish memakai mode penuh.
   */
  draft?: boolean;
  /**
   * Bila diisi, field gambar hanya boleh berisi URL yang diawali prefix ini
   * (gambar hasil upload ke projek itu sendiri). Dipakai di server.
   */
  imageUrlPrefix?: string;
  /** Sama seperti `imageUrlPrefix`, untuk rekaman suara. */
  audioUrlPrefix?: string;
};

function optional<T extends z.ZodType<string>>(schema: T, required: boolean | undefined) {
  return required ? schema : z.union([schema, z.literal("")]);
}

function scalarSchema(field: ScalarField, opts: ValidateOptions): z.ZodType<string> {
  const required = field.required && !opts.draft;
  const req = (s: z.ZodString) => (required ? s.min(1, `${field.label} wajib diisi.`) : s);
  switch (field.type) {
    case "text": {
      const base = req(z.string().trim().max(field.max ?? TEXT_DEFAULT_MAX, `${field.label} terlalu panjang.`));
      if (!field.pattern) return base;
      const re = new RegExp(field.pattern);
      return base.refine((v) => v === "" || re.test(v), field.patternMessage ?? `${field.label}: format tidak valid.`);
    }
    case "textarea":
      return req(z.string().max(field.max ?? TEXTAREA_DEFAULT_MAX, `${field.label} terlalu panjang.`));
    case "date":
      return optional(z.string().regex(DATE, `${field.label}: format tanggal tidak valid.`), required);
    case "time":
      return optional(z.string().regex(TIME, `${field.label}: format jam tidak valid.`), required);
    case "datetime":
      return optional(z.string().regex(DATETIME, `${field.label}: format tanggal & jam tidak valid.`), required);
    case "url":
      return optional(httpUrl, required);
    case "image": {
      const prefix = opts.imageUrlPrefix;
      const img = prefix
        ? httpUrl.refine((v) => v.startsWith(prefix) && !v.slice(prefix.length).includes(".."), `${field.label}: gambar harus diunggah lewat editor.`)
        : httpUrl;
      return optional(img, required);
    }
    case "audio": {
      const prefix = opts.audioUrlPrefix;
      const audio = prefix
        ? httpUrl.refine((v) => v.startsWith(prefix) && !v.slice(prefix.length).includes(".."), `${field.label}: rekaman harus dibuat lewat editor.`)
        : httpUrl;
      return optional(audio, required);
    }
    case "color":
      return optional(z.string().regex(HEX, `${field.label}: warna tidak valid.`), required);
    case "coords":
      return optional(z.string().max(2000).refine((v) => parseCoords(v) !== null, `${field.label}: Koordinat tidak valid.`), required);
    case "select": {
      const values = field.options.map((o) => o.value) as [string, ...string[]];
      return optional(z.enum(values), required) as z.ZodType<string>;
    }
  }
}

function fieldSchema(field: Field, opts: ValidateOptions): z.ZodType {
  if (field.type !== "list") return scalarSchema(field, opts);
  const item = z.object(Object.fromEntries(field.item.map((f) => [f.key, scalarSchema(f, opts)]))).strict();
  const list = z
    .array(item)
    .min(opts.draft ? 0 : (field.min ?? 0), `${field.label}: minimal ${field.min ?? 0} item.`)
    .max(field.max, `${field.label}: maksimal ${field.max} item.`);
  const key = field.unique;
  if (!key) return list;
  const label = field.item.find((f) => f.key === key)?.label ?? key;
  return list.superRefine((items, ctx) => {
    const seen = new Set<unknown>();
    items.forEach((it, i) => {
      const v = (it as Record<string, unknown>)[key];
      if (v === "" || v === undefined) return;
      if (seen.has(v)) ctx.addIssue({ code: "custom", path: [i, key], message: `${label} sudah dipakai di ${field.itemLabel.toLowerCase()} lain.` });
      seen.add(v);
    });
  });
}

/** Bangun validator Zod untuk seluruh data satu template. */
export function buildDataSchema(def: TemplateDefinition, opts: ValidateOptions = {}) {
  const paletteIds = def.theme.palettes.map((p) => p.id) as [string, ...string[]];
  const fontIds = def.theme.fonts.map((f) => f.id) as [string, ...string[]];

  const sections = Object.fromEntries(
    def.schema.sections.map((section) => {
      const shape: Record<string, z.ZodType> = {
        visible: section.toggleable ? z.boolean() : z.literal(true),
      };
      for (const field of section.fields) shape[field.key] = fieldSchema(field, opts);
      return [section.id, z.object(shape).strict()];
    }),
  );

  return z
    .object({
      theme: z
        .object({
          palette: z.enum(paletteIds),
          font: z.enum(fontIds),
          music: def.music ? z.string().max(64).nullable() : z.null(),
          spotify: (def.music ? z.string().regex(SPOTIFY_TRACK_ID, "Link Spotify tidak valid.").nullable() : z.null()).optional(),
        })
        .strict(),
      sections: z.object(sections).strict(),
    })
    .strict();
}

export type ValidationResult =
  | { ok: true }
  | { ok: false; errors: { path: string; message: string }[] };

export function validateTemplateData(def: TemplateDefinition, data: unknown, opts: ValidateOptions = {}): ValidationResult {
  const parsed = buildDataSchema(def, opts).safeParse(data);
  if (parsed.success) return { ok: true };
  return {
    ok: false,
    errors: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
  };
}
