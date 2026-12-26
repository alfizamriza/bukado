import { describe, expect, it } from "vitest";
import { formatCoords, parseCoords } from "@/lib/coords";
import type { TemplateDefinition } from "@/templates/types";
import { validateTemplateData } from "@/templates/validate";

describe("parseCoords", () => {
  it("menerima pasangan angka salinan Google Maps", () => {
    expect(parseCoords("-6.2088, 106.8456")).toEqual({ lat: -6.2088, lng: 106.8456 });
  });
  it("menerima link Google Maps dengan @lat,lng,zoom", () => {
    expect(parseCoords("https://www.google.com/maps/@-8.65,115.2167,14z")).toEqual({ lat: -8.65, lng: 115.2167 });
  });
  it("menerima link Google Maps dengan ?q=lat,lng", () => {
    expect(parseCoords("https://maps.google.com/?q=48.8584,2.2945")).toEqual({ lat: 48.8584, lng: 2.2945 });
  });
  it("menolak di luar rentang, teks biasa, dan kosong", () => {
    for (const bad of ["91, 10", "10, 181", "Bandung", ""]) expect(parseCoords(bad)).toBeNull();
  });
});

describe("formatCoords", () => {
  it("membulatkan ke 5 desimal tanpa nol berlebih", () => {
    expect(formatCoords({ lat: -6.208812, lng: 106.845599 })).toBe("-6.20881,106.8456");
  });
});

describe("validasi field coords", () => {
  const def = {
    key: "t",
    name: "t",
    music: false,
    theme: { palettes: [{ id: "a" }], fonts: [{ id: "f" }] },
    schema: { sections: [{ id: "s", label: "S", toggleable: false, fields: [{ key: "k", label: "Koordinat", type: "coords" }] }] },
  } as unknown as TemplateDefinition;
  const data = (k: string) => ({ theme: { palette: "a", font: "f", music: null }, sections: { s: { visible: true, k } } });

  it("menolak teks yang bukan koordinat", () => {
    const r = validateTemplateData(def, data("abc"));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[0]?.message).toContain("Koordinat tidak valid");
  });
  it("menerima koordinat valid dan kosong", () => {
    expect(validateTemplateData(def, data("-6.2,106.8")).ok).toBe(true);
    expect(validateTemplateData(def, data("")).ok).toBe(true);
  });
});
