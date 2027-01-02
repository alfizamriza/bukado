import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { encodeVoice, readVoice, VOICE_MAX_BYTES, VOICE_MAX_SECONDS, VOICE_RATE, voicePeaks, wrapPcm } from "@/lib/audio/wav";
import { parseSpotifyEntity, spotifyEntityEmbedUrl } from "@/lib/spotify";
import { collectAudioUrls, collectImageUrls } from "@/templates/editor-model";
import { asset, PLANT_ART, SAMPLE_COUPLE, SAMPLE_PHOTOS } from "@/templates/kebun-bunga/assets";
import { arrange, BLOOM_INFO, BLOOMS, resolveStems } from "@/templates/kebun-bunga/bouquet";
import { readContent } from "@/templates/kebun-bunga/content";
import { buildPonds, buildTimeline, cameraPose, heartOutline, inPond, insideHeart, MAX_PONDS, pathX, plantGarden, PLANTS, STOP_ORDER, VIEW_DISTANCE } from "@/templates/kebun-bunga/layout";
import { Governor, pickTier, QUALITY } from "@/templates/kebun-bunga/quality";
import { kebunBungaSpec } from "@/templates/kebun-bunga/spec";
import type { TemplateDefinition } from "@/templates/types";
import { validateTemplateData } from "@/templates/validate";

vi.mock("@/templates/fonts", () => ({ templateFontVariables: "", FONT_VARS: {} }));

const def = kebunBungaSpec as unknown as TemplateDefinition;
const sample = () => structuredClone(kebunBungaSpec.sample);
const ID = "37i9dQZF1DXcBWIGoYBM5M";

describe("perjalanan kamera", () => {
  const t = buildTimeline(STOP_ORDER);

  it("urutan berhenti: surat, buket, foto, suara, playlist, lalu kelopak", () => {
    expect(t.stops.map((s) => s.kind)).toEqual(["surat", "buket", "foto", "suara", "playlist"]);
    const us = [...t.stops.map((s) => s.u), t.flyAt, t.formAt, t.endAt];
    expect([...us].sort((a, b) => a - b)).toEqual(us);
  });

  it("mulai tegak lurus dari atas dan seluruh hati masuk layar HP maupun desktop", () => {
    for (const [aspect, th] of [[375 / 812, Math.tan((62 * Math.PI) / 360)], [1280 / 760, Math.tan((50 * Math.PI) / 360)]] as const) {
      const p = cameraPose(t, 0, th * aspect, th);
      expect(p.pitch).toBeCloseTo(-Math.PI / 2, 2);
      expect(p.ground).toBe(0);
      for (const h of heartOutline(1)) {
        expect(Math.abs(h.x - p.pos.x) / (p.pos.y * th * aspect)).toBeLessThan(1);
        expect(Math.abs(h.z - p.pos.z) / (p.pos.y * th)).toBeLessThan(1);
      }
    }
  });

  it("di tiap pemberhentian kamera berdiri di depan benda dan menghadapnya", () => {
    for (const s of t.stops) {
      const p = cameraPose(t, s.u, 0.4, 0.6);
      expect(p.pos.z - s.pos.z).toBeCloseTo(VIEW_DISTANCE, 1);
      const wanted = -Math.atan2(s.pos.x - p.pos.x, p.pos.z - s.pos.z);
      expect(Math.abs(p.yaw - wanted)).toBeLessThan(0.08);
      expect(p.fly).toBe(0);
    }
  });

  it("bergerak halus: tidak ada lompatan antar langkah gulir kecil", () => {
    let prev = cameraPose(t, 0, 0.4, 0.6);
    for (let u = 0.01; u <= t.endAt; u += 0.01) {
      const p = cameraPose(t, u, 0.4, 0.6);
      expect(Math.abs(p.yaw - prev.yaw)).toBeLessThan(0.06);
      expect(Math.abs(p.pitch - prev.pitch)).toBeLessThan(0.06);
      expect(p.pos.z).toBeLessThanOrEqual(u < 2.4 ? 1000 : prev.pos.z + 0.001);
      prev = p;
    }
    expect(prev.form).toBeCloseTo(1, 2);
  });

  it("tetap berjalan bila semua pemberhentian disembunyikan", () => {
    const empty = buildTimeline([]);
    const p = cameraPose(empty, empty.endAt, 0.4, 0.6);
    expect(Object.values(p.pos).every(Number.isFinite)).toBe(true);
    expect(p.form).toBe(1);
  });
});

describe("kebun", () => {
  const t = buildTimeline(STOP_ORDER);

  it("bentuk hati: lekuk di atas, lancip di bawah", () => {
    expect(insideHeart(0, 1.5)).toBe(true);
    expect(insideHeart(0, 1.5 - 17 * 1.1)).toBe(false);
    expect(insideHeart(9, 1.5 - 17 * 1.1)).toBe(true);
    expect(insideHeart(6, 1.5 + 16)).toBe(false);
  });

  it("hasilnya tetap sama tiap kali dan jumlahnya terkendali", () => {
    const a = plantGarden(t, 1);
    expect(plantGarden(t, 1)).toEqual(a);
    const total = (g: typeof a) => PLANTS.reduce((n, k) => n + g[k].length, 0);
    expect(total(a)).toBeGreaterThan(5000);
    expect(total(a)).toBeLessThan(16000);
    expect(total(plantGarden(t, 0.85))).toBeLessThan(total(a));
  });

  it("tanaman di jalan dan di depan benda selalu merunduk", () => {
    const g = plantGarden(t, 1);
    for (const k of PLANTS) {
      for (const s of g[k]) {
        if (Math.abs(s.x - pathX(s.z)) < 0.85) expect(s.low).toBeGreaterThanOrEqual(1);
      }
    }
  });
});

describe("genangan & kolam", () => {
  it("muat di shader dan terletak di depan kamera, bukan di bawahnya", () => {
    for (const kinds of [[], STOP_ORDER.slice(0, 1), STOP_ORDER]) {
      const t = buildTimeline(kinds);
      const ponds = buildPonds(t);
      expect(ponds.length).toBeLessThanOrEqual(MAX_PONDS);
      const last = ponds[ponds.length - 1]!;
      expect(cameraPose(t, t.endAt, 0.4, 0.6).pos.z).toBeGreaterThan(last.z + last.rz);
      for (const [i, p] of ponds.slice(0, -1).entries()) {
        const s = t.stops[i * 2]!;
        expect(p.z).toBeGreaterThan(s.pos.z);
        expect(p.z + p.rz).toBeLessThan(s.pos.z + VIEW_DISTANCE - 1);
      }
    }
  });

  it("tidak ada bunga yang tumbuh dari dalam air", () => {
    const t = buildTimeline(STOP_ORDER);
    const ponds = buildPonds(t);
    const g = plantGarden(t, 1);
    for (const k of PLANTS) for (const s of g[k]) if (inPond(ponds, s.x, s.z, 0)) expect(s.low).toBe(2);
  });
});

describe("tingkat kualitas", () => {
  const phone = { small: true, memory: 8, cores: 8, renderer: "Adreno 640", floatTargets: true };

  it("dipilih dari ciri perangkat", () => {
    expect(pickTier(phone)).toBe(1);
    expect(pickTier({ ...phone, small: false })).toBe(2);
    expect(pickTier({ ...phone, memory: undefined, cores: undefined })).toBe(1);
    expect(pickTier({ ...phone, memory: 2 })).toBe(0);
    expect(pickTier({ ...phone, floatTargets: false })).toBe(0);
    expect(pickTier({ ...phone, small: false, renderer: "Google SwiftShader" })).toBe(0);
    expect(QUALITY[0].post || QUALITY[0].pbr || QUALITY[0].mirror > 0).toBe(false);
  });

  const run = (g: Governor, ms: (tier: number, dpr: number) => number, start: { tier: 0 | 1 | 2; dpr: number }, frames = 1500) => {
    let now = start;
    let changes = 0;
    for (let i = 0; i < frames; i++) {
      const next = g.sample(ms(now.tier, now.dpr));
      if (next) {
        now = next;
        changes++;
      }
    }
    return { ...now, changes };
  };

  it("perangkat cepat tidak pernah diturunkan", () => {
    const s = { tier: 2, dpr: 2 } as const;
    expect(run(new Governor(s), () => 16.7, s)).toMatchObject({ tier: 2, dpr: 2, changes: 0 });
  });

  it("perangkat lemah berhenti di tingkat pertama yang lancar", () => {
    const s = { tier: 2, dpr: 2 } as const;
    expect(run(new Governor(s), (tier) => [14, 17, 40][tier]!, s)).toMatchObject({ tier: 1, dpr: 2 });
    expect(run(new Governor(s), (tier, dpr) => 20 * dpr + tier * 10, s)).toMatchObject({ tier: 0, dpr: 1.125 });
  });

  it("layar terkunci 30 Hz mendapat kualitas semula kembali", () => {
    const s = { tier: 1, dpr: 1.75 } as const;
    expect(run(new Governor(s), () => 33.3, s)).toMatchObject({ tier: 1, dpr: 1.75 });
  });
});

describe("buket", () => {
  it("pilihan jadi, rangkaian sendiri, dan rangkaian kosong", () => {
    expect(resolveStems("hangat", [])).toContainEqual({ bloom: "poppy", count: 4 });
    expect(resolveStems("rangkai", [{ bunga: "biru", jumlah: "3" }, { bunga: "biru", jumlah: "2" }, { bunga: "ngawur", jumlah: "5" }])).toEqual([{ bloom: "biru", count: 5 }]);
    expect(resolveStems("rangkai", [])).toEqual(resolveStems("manis", []));
  });

  it("semua tangkai dirangkai, termasuk yang hanya lavender", () => {
    const stems = [{ bloom: "peony", count: 3 }, { bloom: "lavender", count: 2 }, { bloom: "daisy", count: 1 }] as const;
    expect(arrange([...stems])).toHaveLength(6);
    expect(arrange([{ bloom: "lavender", count: 1 }])).toHaveLength(1);
    expect(stems[0].count).toBe(3);
  });

  it("pilihan bunga di editor sama dengan yang bisa digambar", () => {
    const list = kebunBungaSpec.schema.sections.find((s) => s.id === "buket")!.fields.find((f) => f.key === "tangkai")!;
    const select = list.type === "list" ? list.item.find((f) => f.key === "bunga")! : null;
    expect(select?.type === "select" ? select.options.map((o) => o.value).sort() : []).toEqual([...BLOOMS].sort());
    expect(Object.keys(BLOOM_INFO).sort()).toEqual([...BLOOMS].sort());
  });
});

describe("isi kebun", () => {
  it("contoh lengkap menampilkan kelima pemberhentian", () => {
    expect(readContent(sample(), "demo").stops).toEqual([...STOP_ORDER]);
  });

  it("kado tayang tidak pernah memakai foto atau suara contoh", () => {
    const c = readContent(sample(), "live");
    expect(c.stops).not.toContain("suara");
    expect(c.stops).not.toContain("foto");
    expect(c.ending.photo).toBe("");
  });

  it("bagian yang disembunyikan dilewati", () => {
    const d = sample();
    d.sections.buket!.visible = false;
    d.sections.playlist!.visible = false;
    expect(readContent(d, "demo").stops).toEqual(["surat", "foto", "suara"]);
  });

  it("semua gambar bawaan tersedia dan disebut di daftar prompt", () => {
    const prompts = readFileSync("docs/prompt-gambar-kebun-bunga.md", "utf8");
    const own = [...Object.values(PLANT_ART), "daun", "pita", "kelopak", "surat", "mikrofon", "piringan", "kupu-merah-muda", "kupu-ungu", "kupu-kuning", "rumput", "awan"];
    for (const url of [...own.map(asset), ...SAMPLE_PHOTOS, SAMPLE_COUPLE, asset("taman-hati")]) {
      expect(existsSync(`public${url}`), url).toBe(true);
      expect(prompts, url).toContain(url.split("/").pop()!);
    }
  });
});

describe("rekaman suara", () => {
  const tone = (s: number, amp = 0.1) => Float32Array.from({ length: VOICE_RATE * s }, (_, i) => Math.sin(i / 8) * amp);

  it("dibuat lalu terbaca kembali, dan suara pelan dinaikkan", () => {
    const wav = encodeVoice(tone(2));
    const v = readVoice(wav)!;
    expect(v.seconds).toBe(2);
    const view = new DataView(v.pcm.buffer, v.pcm.byteOffset);
    let top = 0;
    for (let i = 0; i < v.pcm.byteLength; i += 2) top = Math.max(top, Math.abs(view.getInt16(i, true)));
    expect(top / 32767).toBeCloseTo(0.6, 1);
  });

  it("dipotong pada batas durasi", () => {
    expect(encodeVoice(new Float32Array(VOICE_RATE * (VOICE_MAX_SECONDS + 3))).byteLength).toBe(VOICE_MAX_BYTES);
  });

  it("menolak berkas lain dan WAV dengan format berbeda", () => {
    expect(readVoice(new TextEncoder().encode("<script>alert(1)</script>".repeat(5)))).toBeNull();
    const stereo = encodeVoice(tone(1));
    stereo[22] = 2;
    expect(readVoice(stereo)).toBeNull();
    expect(readVoice(wrapPcm(new Uint8Array(0)))).toBeNull();
  });

  it("data tambahan di luar sampel suara tidak ikut disimpan", () => {
    const wav = encodeVoice(tone(1));
    const extra = new Uint8Array(wav.byteLength + 20).fill(65);
    extra.set(wav);
    expect(wrapPcm(readVoice(extra)!.pcm)).toEqual(wav);
  });

  it("gelombang 0..1, hening tidak menjadi NaN", () => {
    const p = voicePeaks(readVoice(encodeVoice(tone(1)))!.pcm, 40);
    expect(p).toHaveLength(40);
    expect(Math.max(...p)).toBe(1);
    expect(voicePeaks(new Uint8Array(4000), 10).every((v) => v === 0)).toBe(true);
  });

  it("server hanya menerima rekaman milik projek itu sendiri", () => {
    const prefix = "https://x.supabase.co/storage/v1/object/public/project-audio/p1/";
    const ok = (url: string) => {
      const d = sample();
      d.sections.suara!.rekaman = url;
      return validateTemplateData(def, d, { audioUrlPrefix: prefix }).ok;
    };
    expect(ok(`${prefix}a.wav`)).toBe(true);
    expect(ok("")).toBe(true);
    expect(ok("https://jahat.test/a.wav")).toBe(false);
    expect(ok(`${prefix}../p2/a.wav`)).toBe(false);
  });

  it("dikumpulkan terpisah dari gambar", () => {
    const d = sample();
    d.sections.suara!.rekaman = "https://x.test/a.wav";
    d.sections.penutup!.foto = "https://x.test/b.webp";
    expect(collectAudioUrls(def, d)).toEqual(["https://x.test/a.wav"]);
    expect(collectImageUrls(def, d)).toContain("https://x.test/b.webp");
    expect(collectImageUrls(def, d)).not.toContain("https://x.test/a.wav");
  });
});

describe("playlist Spotify", () => {
  it("menerima playlist, album, dan lagu", () => {
    expect(parseSpotifyEntity(`https://open.spotify.com/playlist/${ID}?si=abc`)).toEqual({ kind: "playlist", id: ID });
    expect(parseSpotifyEntity(`https://open.spotify.com/intl-id/album/${ID}`)).toEqual({ kind: "album", id: ID });
    expect(spotifyEntityEmbedUrl({ kind: "track", id: ID })).toBe(`https://open.spotify.com/embed/track/${ID}?utm_source=bukado`);
  });

  it("menolak host lain", () => {
    for (const bad of ["", ID, `http://open.spotify.com/playlist/${ID}`, `https://open.spotify.com.jahat.test/playlist/${ID}`, `https://open.spotify.com/user/${ID}`]) expect(parseSpotifyEntity(bad), bad).toBeNull();
  });
});

describe("migrasi SQL", () => {
  const sql = readFileSync("supabase/migrations/20270101000016_kebun_bunga.sql", "utf8");
  it("mendaftarkan template dan bucket yang dipakai kode", () => {
    expect(sql).toContain("'kebun-bunga'");
    expect(sql).toContain("'project-audio'");
    expect(sql).toContain("project_audio");
  });
});
