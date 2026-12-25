import { describe, expect, it } from "vitest";
import { parseSpotifyTrack, spotifyEmbedUrl } from "@/lib/spotify";
import { kolamTenangSpec } from "@/templates/kolam-tenang/spec";
import type { TemplateDefinition } from "@/templates/types";
import { validateTemplateData } from "@/templates/validate";

const ID = "4cOdK2wGLETKBW3PvgPWqT";

describe("parseSpotifyTrack", () => {
  it.each([
    [`https://open.spotify.com/track/${ID}`],
    [`https://open.spotify.com/track/${ID}?si=abc123`],
    [`https://open.spotify.com/intl-id/track/${ID}`],
    [`https://open.spotify.com/embed/track/${ID}`],
    [`spotify:track:${ID}`],
    [`  ${ID}  `],
  ])("menerima %s", (input) => expect(parseSpotifyTrack(input)).toBe(ID));

  it.each([
    [`http://open.spotify.com/track/${ID}`],
    [`https://evil.com/track/${ID}`],
    [`https://open.spotify.com.evil.com/track/${ID}`],
    [`https://open.spotify.com/album/${ID}`],
    [`https://open.spotify.com/track/${ID}x`],
    ["javascript:alert(1)"],
    [""],
  ])("menolak %s", (input) => expect(parseSpotifyTrack(input)).toBeNull());

  it("URL embed selalu ke host Spotify", () => expect(spotifyEmbedUrl(ID).startsWith("https://open.spotify.com/embed/track/")).toBe(true));
});

describe("theme.spotify di validator", () => {
  const def = kolamTenangSpec as unknown as TemplateDefinition;
  it("sample Kolam Tenang valid penuh", () => expect(validateTemplateData(def, def.sample)).toEqual({ ok: true }));
  it("ID Spotify valid diterima", () => expect(validateTemplateData(def, { ...def.sample, theme: { ...def.sample.theme, spotify: ID } }).ok).toBe(true));
  it("ID Spotify rusak ditolak", () => expect(validateTemplateData(def, { ...def.sample, theme: { ...def.sample.theme, spotify: "bukan-id" } }).ok).toBe(false));
  it("data lama tanpa theme.spotify tetap valid", () => {
    const { spotify: _omit, ...theme } = def.sample.theme;
    void _omit;
    expect(validateTemplateData(def, { ...def.sample, theme }).ok).toBe(true);
  });
});
