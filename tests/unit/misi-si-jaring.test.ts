import { existsSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { acceptedKinds } from "@/lib/janji/server";
import { asset, missionNames, quizOptions, readContent, reply, SHARDS } from "@/templates/misi-si-jaring/content";
import { misiSiJaringSpec } from "@/templates/misi-si-jaring/spec";
import { planTunnel, shardZ } from "@/templates/misi-si-jaring/tunnel";

vi.mock("@/templates/fonts", () => ({ fontFamily: {} }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));

const sample = () => structuredClone(misiSiJaringSpec.sample);

describe("urutan misi", () => {
  it("lengkap", () => expect(readContent(sample(), "demo").steps).toEqual(["buka", "kotak", "kuis", "lilin", "lorong", "ucapan", "undangan", "akhir"]));
  it("bagian yang dimatikan dilewati, ucapan tetap ada", () => {
    const d = sample();
    for (const id of ["kotak", "kuis", "lorong", "undangan"]) d.sections[id]!.visible = false;
    const c = readContent(d, "demo");
    expect(c.steps).toEqual(["buka", "ucapan", "akhir"]);
    expect(missionNames(c)).toEqual([]);
  });
  it("kado tayang tidak memakai gambar contoh", () => {
    const c = readContent(sample(), "live");
    expect(c.box).toBeNull();
    expect(c.memories).toEqual([]);
    expect(c.steps).toEqual(["buka", "kuis", "lilin", "ucapan", "undangan", "akhir"]);
  });
  it("jumlah lilin yang tidak wajar kembali ke 5", () => {
    const d = sample();
    d.sections.kuis!.lilin = "40";
    expect(readContent(d, "demo").quiz!.candles).toBe(5);
  });
});

describe("kuis", () => {
  it("jawaban benar mengikuti hari saat kado dibuka", () => {
    expect(quizOptions(new Date(2027, 0, 2, 12))[0]).toEqual({ id: "hari", label: "Hari Sabtu" });
    expect(quizOptions(new Date(2027, 0, 3, 12))[0]!.label).toBe("Hari Minggu");
  });
  it("tiap pilihan punya balasan sendiri", () => {
    const q = readContent(sample(), "demo").quiz!;
    expect(new Set((["hari", "ultah", "gaktahu"] as const).map((a) => reply(q, a))).size).toBe(3);
  });
});

describe("lorong waktu", () => {
  it.each([1, 5, 12])("%i foto: semua foto di depan ujung lorong", (n) => {
    const p = planTunnel(n, SHARDS);
    expect(p.photos).toHaveLength(n);
    expect(p.shards).toHaveLength(SHARDS);
    for (const f of p.photos) expect(f.z).toBeGreaterThan(p.end - 1);
  });
  it("pecahan tidak bisa tertinggal di belakang kamera", () => {
    for (const s of planTunnel(5, SHARDS).shards) for (let cam = 0; cam > -60; cam -= 3) expect(shardZ(s.z, cam)).toBeLessThanOrEqual(cam - 5);
  });
});

it("semua gambar tokoh tersedia", () => {
  for (const n of ["ayun-bunga", "ayun-dadah", "mikir", "ketawa", "kaget", "tunjuk", "undang", "kota", "contoh-liontin"]) expect(existsSync(`public${asset(n)}`), n).toBe(true);
});

it("template undangan hanya boleh menerima tanda tangan", () => {
  expect(acceptedKinds(misiSiJaringSpec.key)).toEqual(["signature"]);
  expect(acceptedKinds("janji-tahun-baru")).toEqual(["signature", "wish"]);
  expect(acceptedKinds("kebun-bunga")).toEqual([]);
  expect(acceptedKinds(undefined)).toEqual([]);
});
