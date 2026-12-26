import { afterEach, describe, expect, it, vi } from "vitest";
import { startCamera } from "@/templates/photobooth-ultah/booth/camera";
import { stripLayout, STRIP_H, STRIP_W } from "@/templates/photobooth-ultah/booth/compose";
import { applyFilter } from "@/templates/photobooth-ultah/booth/filters";

/** ImageData sederhana untuk Node (tanpa canvas). */
function img(pixels: [number, number, number, number][]) {
  const data = new Uint8ClampedArray(pixels.flat());
  return { data, width: pixels.length, height: 1, colorSpace: "srgb" } as ImageData;
}
const px = (d: ImageData, i: number) => Array.from(d.data.slice(i * 4, i * 4 + 4));
const near = (a: number[], b: number[], tol = 8) => a.slice(0, 3).every((v, i) => Math.abs(v - b[i]!) <= tol);

describe("applyFilter", () => {
  it("asli tidak mengubah piksel", () => {
    expect(px(applyFilter(img([[12, 200, 90, 255]]), "asli"), 0)).toEqual([12, 200, 90, 255]);
  });
  it("maroon memetakan hitam ke tinta #1a1414 dan putih ke krem #f4ead8", () => {
    const out = applyFilter(img([[0, 0, 0, 255], [255, 255, 255, 255]]), "maroon");
    expect(near(px(out, 0), [0x1a, 0x14, 0x14])).toBe(true);
    expect(near(px(out, 1), [0xf4, 0xea, 0xd8])).toBe(true);
  });
  it("halftone hanya menghasilkan dua tingkat terang", () => {
    const pixels = Array.from({ length: 64 }, (_, i) => [i * 4, i * 4, i * 4, 255] as [number, number, number, number]);
    const out = applyFilter({ ...img(pixels), width: 8, height: 8 } as ImageData, "halftone");
    const levels = new Set(Array.from({ length: 64 }, (_, i) => out.data[i * 4]));
    expect(levels.size).toBeLessThanOrEqual(2);
  });
  it("tidak mengubah alpha", () => {
    expect(px(applyFilter(img([[100, 100, 100, 77]]), "sepia"), 0)[3]).toBe(77);
  });
});

describe("startCamera", () => {
  afterEach(() => vi.unstubAllGlobals());
  const video = { play: async () => undefined } as unknown as HTMLVideoElement;

  it("mode file bila mediaDevices tidak ada", async () => {
    vi.stubGlobal("navigator", {});
    expect(await startCamera(video)).toEqual({ mode: "file" });
  });
  it("mode file bila izin kamera ditolak", async () => {
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: () => Promise.reject(new DOMException("no", "NotAllowedError")) } });
    expect(await startCamera(video)).toEqual({ mode: "file" });
  });
});

describe("stripLayout", () => {
  it("strip 1200×3600 berisi 4 frame 4:3 tanpa tumpang tindih plus area judul di bawah", () => {
    const l = stripLayout();
    expect([STRIP_W, STRIP_H]).toEqual([1200, 3600]);
    expect(l.frames).toHaveLength(4);
    for (const f of l.frames) expect(Math.abs(f.w / f.h - 4 / 3)).toBeLessThan(0.01);
    for (let i = 1; i < 4; i++) expect(l.frames[i]!.y).toBeGreaterThanOrEqual(l.frames[i - 1]!.y + l.frames[i - 1]!.h);
    expect(l.caption.y).toBeGreaterThanOrEqual(l.frames[3]!.y + l.frames[3]!.h);
    expect(l.caption.y + l.caption.h).toBeLessThanOrEqual(STRIP_H);
  });
});
