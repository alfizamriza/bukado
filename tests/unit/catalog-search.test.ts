import { describe, expect, it } from "vitest";
import { searchTemplates, typoDistance } from "@/lib/catalog-search";

const t = (name: string, tagline: string, slug: string, category: string, description: string | null = null) => ({ name, tagline, description, category: { slug, name: category } });
const list = [
  t("Janji Senja", "Undangan pernikahan bernuansa senja yang hangat", "undangan", "Undangan Digital"),
  t("Tiup Lilin", "Kartu ulang tahun dengan kue yang bisa ditiup", "kartu", "Kartu Ucapan"),
  t("Kolam Tenang", "Kolam koi interaktif berisi kenangan", "hadiah", "Hadiah Digital"),
];
const search = (query: string, category?: string) => {
  const r = searchTemplates(list, { query, category });
  return { names: r.results.map((x) => x.name), corrected: r.correctedQuery };
};

describe("typoDistance", () => {
  it.each([
    ["senja", "senja", 0],
    ["snja", "senja", 1],
    ["sennja", "senja", 1],
    ["sejna", "senja", 1],
    ["sanja", "senja", 1],
  ])("%s ke %s = %i", (a, b, n) => expect(typoDistance(a, b)).toBe(n));
});

describe("searchTemplates", () => {
  it("cocok persis tidak dibetulkan", () => expect(search("senja")).toEqual({ names: ["Janji Senja"], corrected: null }));
  it("satu kata typo", () => expect(search("pernikhan")).toEqual({ names: ["Janji Senja"], corrected: "pernikahan" }));
  it("beberapa kata typo", () => expect(search("Ulnag tahn")).toEqual({ names: ["Tiup Lilin"], corrected: "ulang tahun" }));
  it("kata benar dibiarkan, hanya typo yang diganti", () => expect(search("kolam tenagn")).toEqual({ names: ["Kolam Tenang"], corrected: "kolam tenang" }));
  it("tetap menghormati kategori", () => expect(search("pernikhan", "kartu")).toEqual({ names: [], corrected: null }));
  it("kata dari kategori lain bukan typo", () => expect(search("kolam", "kartu")).toEqual({ names: [], corrected: null }));
  it("tidak mirip apa pun", () => expect(search("zzzz")).toEqual({ names: [], corrected: null }));
  it("kata pendek harus persis", () => expect(search("kux")).toEqual({ names: [], corrected: null }));
  it("kosong = semua", () => expect(search("  ").names).toHaveLength(3));
});
