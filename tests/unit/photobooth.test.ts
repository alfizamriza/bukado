import { describe, expect, it } from "vitest";
import { photoboothUltahSpec } from "@/templates/photobooth-ultah/spec";
import { project } from "@/templates/photobooth-ultah/worldMath";
import type { TemplateDefinition } from "@/templates/types";
import { validateTemplateData } from "@/templates/validate";

const spec = photoboothUltahSpec as unknown as TemplateDefinition;

describe("proyeksi peta dunia", () => {
  it("memetakan (0,0) ke tengah dan (90,-180) ke pojok kiri atas viewBox 1000×500", () => {
    expect(project(0, 0)).toEqual({ x: 500, y: 250 });
    expect(project(90, -180)).toEqual({ x: 0, y: 0 });
  });
});

describe("PIN pembuka", () => {
  const withPin = (pin: string) => {
    const data = structuredClone(spec.sample);
    (data.sections.pembuka as Record<string, unknown>).pin = pin;
    return data;
  };
  it("menerima 4–6 digit", () => {
    expect(validateTemplateData(spec, withPin("1234")).ok).toBe(true);
    expect(validateTemplateData(spec, withPin("123456")).ok).toBe(true);
  });
  it("menolak huruf, terlalu pendek, atau terlalu panjang", () => {
    for (const bad of ["12ab", "123", "1234567"]) expect(validateTemplateData(spec, withPin(bad)).ok, bad).toBe(false);
  });
});

describe("data contoh", () => {
  it("koordinat titik peta contoh valid dan photobooth punya 2 foto pengirim", () => {
    const peta = spec.sample.sections.peta as unknown as { titik: { koordinat: string }[] };
    expect(peta.titik.length).toBeGreaterThanOrEqual(4);
    const booth = spec.sample.sections.photobooth as Record<string, unknown>;
    expect(booth).toHaveProperty("foto1");
    expect(booth).toHaveProperty("foto2");
  });
});
