import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const PROJECT_ID = "11111111-1111-4111-8111-111111111111";
const FUTURE = new Date(Date.now() + 86_400_000).toISOString();
const PAST = new Date(Date.now() - 86_400_000).toISOString();

type ProjectRow = Record<string, unknown> | null;
const state = {
  project: null as ProjectRow,
  componentKey: "photobooth-ultah",
  stripCount: 0,
  uploads: [] as { path: string; contentType?: string }[],
  inserts: [] as Record<string, unknown>[],
  signOptions: [] as unknown[],
};

function activeProject(id = PROJECT_ID): Record<string, unknown> {
  return {
    id,
    template_id: "tpl",
    published_data: { ok: true },
    is_lifetime: false,
    active_until: FUTURE,
    pending_days: 0,
    publish_deadline: null,
    first_published_at: PAST,
    disabled_at: null,
  };
}

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: (table: string) => {
      const q = {
        select: () => q,
        eq: () => q,
        maybeSingle: async () =>
          table === "projects" ? { data: state.project, error: null } : { data: { component_key: state.componentKey }, error: null },
        insert: async (row: Record<string, unknown>) => {
          state.inserts.push(row);
          return { error: null };
        },
        order: async () => ({ data: [{ id: "s1", path: `${PROJECT_ID}/a.jpg`, created_at: PAST }], error: null }),
        then: (resolve: (v: unknown) => void) => resolve({ count: state.stripCount, error: null }),
      };
      return q;
    },
    storage: {
      from: () => ({
        upload: async (path: string, _data: unknown, opts: { contentType?: string }) => {
          state.uploads.push({ path, contentType: opts.contentType });
          return { error: null };
        },
        remove: async () => ({ error: null }),
        createSignedUrls: async (paths: string[], _exp: number, opts?: unknown) => {
          state.signOptions.push(opts);
          return { data: paths.map((p) => ({ signedUrl: `https://x/${p}` })), error: null };
        },
      }),
    },
  }),
}));

const { POST } = await import("@/app/api/booth/[slug]/route");

let ipSeq = 0;
async function jpeg(): Promise<Blob> {
  const buf = await sharp({ create: { width: 40, height: 120, channels: 3, background: "#7a1712" } }).jpeg().toBuffer();
  return new Blob([new Uint8Array(buf)], { type: "image/jpeg" });
}
async function send(file: Blob, opts: { ip?: string; slug?: string } = {}) {
  const form = new FormData();
  form.set("strip", file, "strip.jpg");
  const req = new Request(`http://localhost/api/booth/${opts.slug ?? "nadia-ultah"}`, {
    method: "POST",
    body: form,
    headers: { origin: "http://localhost", "x-forwarded-for": opts.ip ?? `10.0.0.${++ipSeq}` },
  });
  return POST(req, { params: Promise.resolve({ slug: opts.slug ?? "nadia-ultah" }) });
}

beforeEach(() => {
  state.project = activeProject(`${String(++ipSeq).padStart(8, "0")}-1111-4111-8111-111111111111`);
  state.componentKey = "photobooth-ultah";
  state.stripCount = 0;
  state.uploads = [];
  state.inserts = [];
});

describe("POST /api/booth/[slug]", () => {
  it("404 bila kado tidak ada", async () => {
    state.project = null;
    expect((await send(await jpeg())).status).toBe(404);
  });

  it("403 bila masa aktif habis atau dinonaktifkan", async () => {
    state.project = { ...activeProject(), active_until: PAST };
    expect((await send(await jpeg())).status).toBe(403);
    state.project = { ...activeProject(), disabled_at: PAST };
    expect((await send(await jpeg())).status).toBe(403);
  });

  it("404 bila template bukan photobooth", async () => {
    state.componentKey = "buku-kenangan";
    expect((await send(await jpeg())).status).toBe(404);
  });

  it("403 bila belum dipublish", async () => {
    state.project = { ...activeProject(), published_data: null };
    expect((await send(await jpeg())).status).toBe(403);
  });

  it("413 bila file lebih dari 6 MB", async () => {
    const big = new Blob([new Uint8Array(6 * 1024 * 1024 + 10)], { type: "image/jpeg" });
    expect((await send(big)).status).toBe(413);
  });

  it("400 bila bukan gambar", async () => {
    const res = await send(new Blob(["bukan gambar"], { type: "image/jpeg" }));
    expect(res.status).toBe(400);
    expect(state.uploads).toHaveLength(0);
  });

  it("429 bila kuota 10 strip penuh", async () => {
    state.stripCount = 10;
    const res = await send(await jpeg());
    expect(res.status).toBe(429);
    expect(((await res.json()) as { error: string }).error).toBe("Kuota strip kado ini sudah penuh.");
  });

  it("429 untuk unggahan ke-6 dari IP yang sama dalam semenit", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      state.project = activeProject(`${String(900 + i).padStart(8, "0")}-1111-4111-8111-111111111111`);
      statuses.push((await send(await jpeg(), { ip: "192.168.9.9" })).status);
    }
    expect(statuses.slice(0, 5)).toEqual([201, 201, 201, 201, 201]);
    expect(statuses[5]).toBe(429);
  });

  it("201: menyimpan JPEG ke path projek dan mencatat baris", async () => {
    const id = state.project!.id as string;
    const res = await send(await jpeg());
    expect(res.status).toBe(201);
    expect(state.uploads[0]?.path).toMatch(new RegExp(`^${id}/[0-9a-f-]{36}\\.jpg$`));
    expect(state.uploads[0]?.contentType).toBe("image/jpeg");
    expect(state.inserts[0]).toMatchObject({ project_id: id, path: state.uploads[0]?.path });
  });
});

describe("listBoothStrips", () => {
  it("signed URL memaksa unduhan (atribut download diabaikan untuk URL lintas domain)", async () => {
    const { listBoothStrips } = await import("@/lib/booth/server");
    state.signOptions = [];
    const strips = await listBoothStrips(PROJECT_ID);
    expect(strips).toHaveLength(1);
    expect(state.signOptions[0]).toMatchObject({ download: expect.stringMatching(/\.jpg$/) });
  });
});
