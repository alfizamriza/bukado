import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { collectImageUrls } from "@/templates/editor-model";
import { janjiTahunBaruSpec } from "@/templates/janji-tahun-baru/spec";
import type { TemplateDefinition } from "@/templates/types";
import { validateTemplateData } from "@/templates/validate";

const spec = janjiTahunBaruSpec as unknown as TemplateDefinition;
const sha = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
const withMonths = (months: string[]) => {
  const data = structuredClone(spec.sample);
  (data.sections.buku as Record<string, unknown>).bulan = months.map((bulan) => ({ bulan, judul: "x", cerita: "", foto1: "", foto2: "", foto3: "" }));
  return data;
};

describe("template Janji Tahun Baru", () => {
  it("data contoh lolos validator penuh", () => {
    expect(validateTemplateData(spec, spec.sample)).toEqual({ ok: true });
  });

  it("menolak bulan yang dipilih dua kali", () => {
    const r = validateTemplateData(spec, withMonths(["1", "2", "1"]));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.some((e) => e.path === "sections.buku.bulan.2.bulan")).toBe(true);
  });

  it("menerima 12 bulan berbeda dan menolak bulan di luar 1–12", () => {
    expect(validateTemplateData(spec, withMonths(Array.from({ length: 12 }, (_, i) => String(i + 1)))).ok).toBe(true);
    expect(validateTemplateData(spec, withMonths(["13"])).ok).toBe(false);
  });

  it("tanda tangan pengirim adalah field gambar (ikut validasi & pembersihan gambar)", () => {
    const data = structuredClone(spec.sample);
    (data.sections.surat as Record<string, unknown>).ttd = "https://x.supabase.co/storage/v1/object/public/project-images/p/ttd.webp";
    expect(collectImageUrls(spec, data)).toContain("https://x.supabase.co/storage/v1/object/public/project-images/p/ttd.webp");
    expect(validateTemplateData(spec, data, { imageUrlPrefix: "https://lain/" }).ok).toBe(false);
  });
});

describe("sumber ThreeUI yang disalin", () => {
  // SHA-256 dari brief ThreeUI; file ini tidak boleh berubah.
  const exact: Record<string, string> = {
    "src/templates/janji-tahun-baru/threeui/warp-field/WarpFieldBackground.tsx": "c78637ee3419deed6c364f4252ed77adfda3a215eb1b82510450a9b7fadefcbe",
    "src/templates/janji-tahun-baru/threeui/warp-field/warpFieldRenderer.ts": "c9872c53dd505dea2d87c79e34b9eedd358b5dc32b385d48280fe252f595a44e",
    "src/templates/janji-tahun-baru/threeui/threeui.css": "efe4447139f1358dd8e9be68edf6fa46cbefbd1de423a4d6c439ca61d2c8eccf",
    "src/templates/janji-tahun-baru/threeui/star-portal/imaginie-starfield.html": "002199215e124a85177585fc5cb84333f471562176f94c8d8e4456c79d721295",
  };
  it.each(Object.entries(exact))("%s tidak berubah", (path, hash) => {
    expect(sha(path)).toBe(hash);
  });

  it("renderer Temple Night hanya berubah di titik yang ditandai Bukado", () => {
    const src = readFileSync("src/templates/janji-tahun-baru/threeui/temple-night/templeNightRenderer.js", "utf8");
    expect(src).toContain('import * as THREE from "three149";');
    // 1 penjelasan di kepala file + 3 titik ubahan (onSceneReady, onFrame, onDispose).
    expect(src.match(/Bukado:/g)?.length).toBe(4);
  });

  it("modul string Star Portal sama persis dengan HTML aslinya", async () => {
    const { default: source } = await import("@/templates/janji-tahun-baru/threeui/star-portal/starfieldSource");
    expect(source).toBe(readFileSync("src/templates/janji-tahun-baru/threeui/star-portal/imaginie-starfield.html", "utf8"));
  });

  it("rak buku memakai three lokal, tidak memuat atlas sampul, dan menunggu data dari host", () => {
    const html = readFileSync("public/janji-tahun-baru/shelf.html", "utf8");
    expect(html).not.toContain("cdn.jsdelivr.net");
    expect(html).not.toContain("coverAtlasImage.src =");
    expect(html).toContain("bukadoShelfReady");
    expect(html).toContain("event.origin !== location.origin");
  });

  it("rak buku menyusun buku per bulan dan memuat fotonya tanpa error", async () => {
    const html = readFileSync("public/janji-tahun-baru/shelf.html", "utf8");
    const start = html.indexOf("    function buildMonthBooks(payload) {");
    const end = html.indexOf("    function drawMonthPhoto(");
    expect(start).toBeGreaterThan(0);
    expect(end).toBeGreaterThan(start);
    class FakeImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      crossOrigin = "";
      decoding = "";
      set src(url: string) {
        queueMicrotask(() => (url.includes("rusak") ? this.onerror?.() : this.onload?.()));
      }
    }
    const factory = new Function(
      "Image",
      `const AUTHORED_BOOKS = [{ seed: 10, title: "x" }];
       const BUKADO_MONTHS = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
       const BUKADO_ROMAN = ["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII"];
       let BUKADO_HEADER = "";
       ${html.slice(start, end)}
       return { buildMonthBooks, loadMonthPhotos, header: () => BUKADO_HEADER };`,
    );
    const shelf = factory(FakeImage);
    const books = shelf.buildMonthBooks({
      header: "Moment kita",
      footer: "untuk Nadia",
      months: [
        { month: "3", title: "Awal", story: "Cerita", photos: ["/a.webp", "/rusak.webp"] },
        { month: "12", title: "", story: "", photos: [] },
      ],
    });
    expect(books.map((b: { title: string }) => b.title)).toEqual(["Maret", "Desember"]);
    expect(books[0].motif).toBe("Awal");
    expect(books[1].note).toBe("Desember");
    expect(shelf.header()).toBe("MOMENT KITA");
    await shelf.loadMonthPhotos(books);
    expect(books[0].photoImages).toHaveLength(1);
    expect(books[1].photoImages).toHaveLength(0);
  });
});
