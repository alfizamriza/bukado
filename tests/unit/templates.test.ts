import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { janjiSenjaSpec } from "@/templates/janji-senja/spec";
import { kolamTenangSpec } from "@/templates/kolam-tenang/spec";
import { bukuKenanganSpec } from "@/templates/buku-kenangan/spec";
import { kotakRinduSpec } from "@/templates/kotak-rindu/spec";
import { tiupLilinSpec } from "@/templates/tiup-lilin/spec";
import { photoboothUltahSpec } from "@/templates/photobooth-ultah/spec";
import { janjiTahunBaruSpec } from "@/templates/janji-tahun-baru/spec";
import { benangRestuSpec } from "@/templates/benang-restu/spec";
import { kebunBungaSpec } from "@/templates/kebun-bunga/spec";
import { misiSiJaringSpec } from "@/templates/misi-si-jaring/spec";
import type { TemplateDefinition } from "@/templates/types";
import { buildDataSchema, validateTemplateData } from "@/templates/validate";

// Spec murni (tanpa komponen React) cukup untuk menguji skema & validator.
const specs = [janjiSenjaSpec, tiupLilinSpec, kotakRinduSpec, kolamTenangSpec, bukuKenanganSpec, photoboothUltahSpec, janjiTahunBaruSpec, benangRestuSpec, kebunBungaSpec, misiSiJaringSpec] as unknown as TemplateDefinition[];
const clone = <T,>(v: T): T => structuredClone(v);

describe.each(specs.map((s) => [s.key, s] as const))("template %s", (_key, spec) => {
  it("data contoh lolos validator", () => {
    const result = validateTemplateData(spec, spec.sample);
    if (!result.ok) console.error(result.errors);
    expect(result.ok).toBe(true);
  });

  it("id bagian unik dan kunci field unik per bagian", () => {
    const ids = spec.schema.sections.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const section of spec.schema.sections) {
      const keys = section.fields.map((f) => f.key);
      expect(new Set(keys).size, section.id).toBe(keys.length);
      expect(keys, section.id).not.toContain("visible");
    }
  });

  it("data contoh punya nilai untuk setiap bagian di skema", () => {
    for (const section of spec.schema.sections) expect(spec.sample.sections[section.id], section.id).toBeDefined();
  });

  it("menolak palet yang tidak tersedia", () => {
    const data = clone(spec.sample);
    data.theme.palette = "neon-ngawur";
    expect(validateTemplateData(spec, data).ok).toBe(false);
  });

  it("menolak bagian wajib yang disembunyikan", () => {
    const fixed = spec.schema.sections.find((s) => !s.toggleable)!;
    const data = clone(spec.sample);
    data.sections[fixed.id]!.visible = false;
    expect(validateTemplateData(spec, data).ok).toBe(false);
  });

  it("menolak field yang tidak ada di skema (data liar)", () => {
    const data = clone(spec.sample);
    (data.sections[spec.schema.sections[0]!.id] as Record<string, unknown>).skrip = "<script>";
    expect(validateTemplateData(spec, data).ok).toBe(false);
  });

  it("menolak field wajib yang kosong", () => {
    for (const section of spec.schema.sections) {
      const req = section.fields.find((f) => f.type !== "list" && f.required);
      if (!req) continue;
      const data = clone(spec.sample);
      (data.sections[section.id] as Record<string, unknown>)[req.key] = "";
      expect(validateTemplateData(spec, data).ok, `${section.id}.${req.key}`).toBe(false);
    }
  });
});

describe("validator field", () => {
  it("URL hanya http/https (mencegah javascript:)", () => {
    const data = clone(janjiSenjaSpec.sample);
    (data.sections.acara as unknown as { daftar: { peta: string }[] }).daftar[0]!.peta = "javascript:alert(1)";
    expect(validateTemplateData(janjiSenjaSpec as TemplateDefinition, data).ok).toBe(false);
  });

  it("gambar kosong boleh, URL gambar https boleh", () => {
    const data = clone(janjiSenjaSpec.sample);
    (data.sections.sampul as Record<string, unknown>).foto = "https://contoh.supabase.co/storage/v1/object/public/a.webp";
    expect(validateTemplateData(janjiSenjaSpec as TemplateDefinition, data).ok).toBe(true);
  });

  it("batas jumlah item daftar", () => {
    const data = clone(janjiSenjaSpec.sample);
    const acara = data.sections.acara as unknown as { daftar: unknown[] };
    acara.daftar = Array(5).fill(acara.daftar[0]);
    expect(validateTemplateData(janjiSenjaSpec as TemplateDefinition, data).ok).toBe(false);
  });

  it("format tanggal & jam", () => {
    const schema = buildDataSchema(janjiSenjaSpec as TemplateDefinition);
    const data = clone(janjiSenjaSpec.sample);
    (data.sections.hitungMundur as Record<string, unknown>).target = "besok pagi";
    expect(schema.safeParse(data).success).toBe(false);
  });
});

describe("registry ↔ seed database", () => {
  it("setiap component_key di seed punya spec di kode", () => {
    const sql = readFileSync("supabase/migrations/20261225000003_catalog.sql", "utf8");
    const seeded = [...sql.matchAll(/\('([a-z-]+)', '([a-z-]+)', \(select id from public\.categories/g)].map((m) => m[2]);
    expect(seeded.length).toBe(3);
    const keys = specs.map((s) => s.key);
    for (const key of seeded) expect(keys).toContain(key);
  });
});
