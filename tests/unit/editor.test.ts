import { describe, expect, it } from "vitest";
import { canEdit, projectAccess, type ProjectAccessInput } from "@/lib/projects/access";
import { collectImageUrls, emptyItem, normalizeTemplateData } from "@/templates/editor-model";
import { janjiSenjaSpec } from "@/templates/janji-senja/spec";
import { kotakRinduSpec } from "@/templates/kotak-rindu/spec";
import { tiupLilinSpec } from "@/templates/tiup-lilin/spec";
import type { ListField, TemplateDefinition } from "@/templates/types";
import { validateTemplateData } from "@/templates/validate";

// Spec murni (tanpa komponen React/font).
const specs = [janjiSenjaSpec, tiupLilinSpec, kotakRinduSpec] as unknown as TemplateDefinition[];
const templateRegistry = new Map(specs.map((s) => [s.key, s]));

const NOW = Date.parse("2026-12-25T12:00:00Z");
const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString();
const base: ProjectAccessInput = {
  is_lifetime: false,
  active_until: null,
  pending_days: 0,
  publish_deadline: null,
  first_published_at: null,
  disabled_at: null,
};

describe("projectAccess", () => {
  it("belum dibayar", () => {
    const a = projectAccess(base, NOW);
    expect(a.state).toBe("unpaid");
    expect(canEdit(a)).toBe(false);
  });
  it("sudah dibayar, belum publish", () => {
    const a = projectAccess({ ...base, pending_days: 30, publish_deadline: iso(NOW + 10 * DAY) }, NOW);
    expect(a).toEqual({ state: "ready", pendingDays: 30, startsBy: iso(NOW + 10 * DAY) });
    expect(canEdit(a)).toBe(true);
  });
  it("lewat deadline tanpa publish → mulai otomatis di deadline", () => {
    const a = projectAccess({ ...base, pending_days: 7, publish_deadline: iso(NOW - 2 * DAY) }, NOW);
    expect(a).toEqual({ state: "active", activeUntil: iso(NOW + 5 * DAY), autoStarted: true });
  });
  it("mulai otomatis lalu habis", () => {
    const a = projectAccess({ ...base, pending_days: 7, publish_deadline: iso(NOW - 8 * DAY) }, NOW);
    expect(a.state).toBe("expired");
    expect(canEdit(a)).toBe(false);
  });
  it("aktif / kedaluwarsa / selamanya / diblokir", () => {
    expect(projectAccess({ ...base, active_until: iso(NOW + DAY) }, NOW).state).toBe("active");
    expect(projectAccess({ ...base, active_until: iso(NOW - DAY) }, NOW).state).toBe("expired");
    expect(projectAccess({ ...base, is_lifetime: true }, NOW).state).toBe("lifetime");
    expect(projectAccess({ ...base, is_lifetime: true, disabled_at: iso(NOW) }, NOW).state).toBe("disabled");
  });
});

describe("normalizeTemplateData", () => {
  for (const def of templateRegistry.values()) {
    it(`${def.key}: sampel tetap sama setelah dinormalisasi`, () => {
      expect(normalizeTemplateData(def, def.sample)).toEqual(def.sample);
    });
    it(`${def.key}: data kosong menjadi bentuk lengkap yang lolos validasi draf`, () => {
      const data = normalizeTemplateData(def, {});
      expect(Object.keys(data.sections)).toEqual(def.schema.sections.map((s) => s.id));
      expect(validateTemplateData(def, data, { draft: true })).toEqual({ ok: true });
    });
  }

  it("membuang kunci asing & memotong list yang melebihi maksimum", () => {
    const def = templateRegistry.get("janji-senja")!;
    const raw = structuredClone(def.sample) as unknown as Record<string, Record<string, Record<string, unknown>>>;
    raw.sections!.sampul!.jahat = "<script>";
    raw.sections!.galeri!.foto = Array.from({ length: 20 }, () => ({ gambar: "", keterangan: "x", lain: 1 }));
    const data = normalizeTemplateData(def, raw);
    expect(data.sections.sampul).not.toHaveProperty("jahat");
    expect((data.sections.galeri!.foto as unknown[]).length).toBe(9);
    expect((data.sections.galeri!.foto as Record<string, unknown>[])[0]).toEqual({ gambar: "", keterangan: "x" });
  });

  it("emptyItem mengikuti field list", () => {
    const def = templateRegistry.get("janji-senja")!;
    const acara = def.schema.sections.find((s) => s.id === "acara")!.fields[0] as ListField;
    expect(Object.keys(emptyItem(acara))).toEqual(acara.item.map((f) => f.key));
  });
});

describe("validasi gambar & mode draf", () => {
  const def = templateRegistry.get("janji-senja")!;
  const prefix = "https://x.supabase.co/storage/v1/object/public/project-images/11111111-1111-1111-1111-111111111111/";

  it("mode draf mengizinkan field wajib kosong, mode penuh tidak", () => {
    const data = structuredClone(def.sample);
    data.sections.sampul!.namaSatu = "";
    expect(validateTemplateData(def, data, { draft: true }).ok).toBe(true);
    expect(validateTemplateData(def, data).ok).toBe(false);
  });

  it("gambar harus dari prefix projek", () => {
    const data = structuredClone(def.sample);
    data.sections.sampul!.foto = `${prefix}22222222-2222-2222-2222-222222222222.webp`;
    expect(validateTemplateData(def, data, { draft: true, imageUrlPrefix: prefix }).ok).toBe(true);
    data.sections.sampul!.foto = "https://contoh.com/a.jpg";
    expect(validateTemplateData(def, data, { draft: true, imageUrlPrefix: prefix }).ok).toBe(false);
    data.sections.sampul!.foto = `${prefix}../lain/a.webp`;
    expect(validateTemplateData(def, data, { draft: true, imageUrlPrefix: prefix }).ok).toBe(false);
  });

  it("collectImageUrls mengambil gambar tunggal & dalam list", () => {
    const data = structuredClone(def.sample);
    data.sections.sampul!.foto = `${prefix}a.webp`;
    (data.sections.galeri!.foto as Record<string, string>[])[1]!.gambar = `${prefix}b.webp`;
    expect(collectImageUrls(def, data)).toEqual([`${prefix}a.webp`, `${prefix}b.webp`]);
  });
});

describe("slug & QR", async () => {
  const { slugify, validateSlug } = await import("@/lib/slug");
  const { buildQrSvg, parseQrConfig, contrastRatio, DEFAULT_QR_CONFIG } = await import("@/lib/qr");

  it("slugify & validateSlug", () => {
    expect(slugify("Raka & Nadia!")).toBe("raka-nadia");
    expect(slugify("  Ulang Tahun Ké-17  ")).toBe("ulang-tahun-ke-17");
    expect(validateSlug("raka-nadia")).toEqual({ ok: true, slug: "raka-nadia" });
    expect(validateSlug("ab").ok).toBe(false);
    expect(validateSlug("raka--nadia").ok).toBe(false);
    expect(validateSlug("-raka").ok).toBe(false);
    expect(validateSlug("dashboard").ok).toBe(false);
    expect(validateSlug("katalog").ok).toBe(false);
    expect(validateSlug("x".repeat(41)).ok).toBe(false);
  });

  it("qr_config tidak valid → default; label di-escape", () => {
    expect(parseQrConfig({ fg: "red" })).toEqual(DEFAULT_QR_CONFIG);
    expect(parseQrConfig(null)).toEqual(DEFAULT_QR_CONFIG);
    const svg = buildQrSvg("https://contoh.test/abc", { ...DEFAULT_QR_CONFIG, label: '<script>"x"' });
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("&lt;script&gt;");
    expect(svg.startsWith("<svg")).toBe(true);
  });

  it("kontras warna", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
  });
});

describe("normalizeTemplateData: bagian baru di template lama", () => {
  it("bagian toggleable yang belum ada di data tersimpan disembunyikan, bukan tampil kosong", async () => {
    const { photoboothUltahSpec } = await import("@/templates/photobooth-ultah/spec");
    const spec = photoboothUltahSpec as unknown as Parameters<typeof normalizeTemplateData>[0];
    const old = structuredClone(spec.sample) as { sections: Record<string, unknown> };
    delete old.sections.roda;
    const data = normalizeTemplateData(spec, old);
    expect(data.sections.roda?.visible).toBe(false);
    expect(data.sections.peta?.visible).toBe(true);
    expect(data.sections.surat?.visible).toBe(true);
  });
});
