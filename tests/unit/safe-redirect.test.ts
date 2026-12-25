import { describe, expect, it } from "vitest";
import { isGuestOnlyPath, isProtectedPath, safeNextPath } from "@/lib/safe-redirect";

describe("safeNextPath", () => {
  it("mengizinkan path internal beserta query dan hash", () => {
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
    expect(safeNextPath("/beli/janji-senja?paket=30d#ringkasan")).toBe("/beli/janji-senja?paket=30d#ringkasan");
  });

  it.each([
    ["//evil.com"],
    ["/\\evil.com"],
    ["https://evil.com"],
    ["http:/evil.com"],
    ["javascript:alert(1)"],
    ["evil.com"],
    ["/ /evil.com"],
    ["/\tevil"],
    ["/%0d%0aSet-Cookie:x"],
  ])("menolak %s", (input) => {
    const out = safeNextPath(input);
    expect(out.startsWith("/")).toBe(true);
    expect(out.startsWith("//")).toBe(false);
    if (!input.startsWith("/%0d")) expect(out).toBe("/dashboard");
  });

  it("memakai fallback untuk nilai kosong / bukan string / terlalu panjang", () => {
    expect(safeNextPath(undefined)).toBe("/dashboard");
    expect(safeNextPath(["/a", "/b"])).toBe("/dashboard");
    expect(safeNextPath("")).toBe("/dashboard");
    expect(safeNextPath(`/${"a".repeat(600)}`)).toBe("/dashboard");
    expect(safeNextPath(null, "/atur-sandi")).toBe("/atur-sandi");
  });
});

describe("route terlindungi", () => {
  it("mengenali prefix yang wajib login", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/dashboard/projek/123")).toBe(true);
    expect(isProtectedPath("/admin")).toBe(true);
    expect(isProtectedPath("/editor/abc")).toBe(true);
  });

  it("tidak salah menangkap slug publik yang mirip", () => {
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/katalog")).toBe(false);
    expect(isProtectedPath("/dashboardku")).toBe(false);
    expect(isProtectedPath("/administrasi-cinta")).toBe(false);
  });

  it("halaman khusus tamu", () => {
    expect(isGuestOnlyPath("/masuk")).toBe(true);
    expect(isGuestOnlyPath("/atur-sandi")).toBe(false);
  });
});
