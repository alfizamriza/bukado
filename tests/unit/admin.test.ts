import { describe, expect, it } from "vitest";
import { formBool, isoToWibLocal, looksLikeMp3, wibLocalToIso } from "@/lib/admin/form";

describe("helper form admin", () => {
  it("datetime-local WIB ↔ ISO", () => {
    expect(wibLocalToIso("2026-12-31T23:59")).toBe("2026-12-31T16:59:00.000Z");
    expect(wibLocalToIso("2026-12-31T23:59:30")).toBe("2026-12-31T16:59:30.000Z");
    expect(wibLocalToIso("")).toBeNull();
    expect(wibLocalToIso("31/12/2026")).toBeNull();
    expect(wibLocalToIso(null)).toBeNull();
    expect(isoToWibLocal("2026-12-31T16:59:00.000Z")).toBe("2026-12-31T23:59");
    expect(isoToWibLocal(null)).toBe("");
  });

  it("checkbox", () => {
    const fd = new FormData();
    fd.set("a", "on");
    expect(formBool(fd, "a")).toBe(true);
    expect(formBool(fd, "b")).toBe(false);
  });

  it("deteksi MP3", () => {
    expect(looksLikeMp3(new Uint8Array([0x49, 0x44, 0x33, 4]))).toBe(true); // ID3
    expect(looksLikeMp3(new Uint8Array([0xff, 0xfb, 0x90, 0]))).toBe(true); // frame MPEG
    expect(looksLikeMp3(new TextEncoder().encode("<svg"))).toBe(false);
    expect(looksLikeMp3(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(false); // PNG
  });
});
