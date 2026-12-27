import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const FUTURE = new Date(Date.now() + 86_400_000).toISOString();
const PAST = new Date(Date.now() - 86_400_000).toISOString();

const state = {
  project: null as Record<string, unknown> | null,
  componentKey: "janji-tahun-baru",
  count: 0,
  uploads: [] as { path: string; contentType?: string; bytes: number }[],
  inserts: [] as Record<string, unknown>[],
  removed: [] as string[],
};

let seq = 0;
const nextId = () => `${String(++seq).padStart(8, "0")}-2222-4222-8222-222222222222`;
function activeProject(id = nextId()): Record<string, unknown> {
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
        then: (resolve: (v: unknown) => void) => resolve({ count: state.count, error: null }),
      };
      return q;
    },
    storage: {
      from: () => ({
        upload: async (path: string, data: Buffer, opts: { contentType?: string }) => {
          state.uploads.push({ path, contentType: opts.contentType, bytes: data.length });
          return { error: null };
        },
        remove: async (paths: string[]) => {
          state.removed.push(...paths);
          return { error: null };
        },
      }),
    },
  }),
}));

const { POST } = await import("@/app/api/janji/[slug]/route");

async function png(width = 300, height = 120): Promise<Blob> {
  const buf = await sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer();
  return new Blob([new Uint8Array(buf)], { type: "image/png" });
}
async function send(fields: Record<string, string | Blob>, opts: { ip?: string; origin?: string } = {}) {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) {
    if (typeof v === "string") form.set(k, v);
    else form.set(k, v, "ttd.png");
  }
  const req = new Request("http://localhost/api/janji/nadia-2027", {
    method: "POST",
    body: form,
    headers: { origin: opts.origin ?? "http://localhost", "x-forwarded-for": opts.ip ?? `10.1.0.${++seq}` },
  });
  return POST(req, { params: Promise.resolve({ slug: "nadia-2027" }) });
}

beforeEach(() => {
  state.project = activeProject();
  state.componentKey = "janji-tahun-baru";
  state.count = 0;
  state.uploads = [];
  state.inserts = [];
  state.removed = [];
});

describe("POST /api/janji/[slug]", () => {
  it("403 bila asal permintaan dari situs lain", async () => {
    expect((await send({ kind: "wish", text: "halo" }, { origin: "https://jahat.example" })).status).toBe(403);
  });

  it("404 bila kado tidak ada atau templatenya bukan Janji Tahun Baru", async () => {
    state.project = null;
    expect((await send({ kind: "wish", text: "halo" })).status).toBe(404);
    state.project = activeProject();
    state.componentKey = "photobooth-ultah";
    expect((await send({ kind: "wish", text: "halo" })).status).toBe(404);
  });

  it("403 bila belum dipublish atau masa aktif habis", async () => {
    state.project = { ...activeProject(), published_data: null };
    expect((await send({ kind: "wish", text: "halo" })).status).toBe(403);
    state.project = { ...activeProject(), active_until: PAST };
    expect((await send({ kind: "wish", text: "halo" })).status).toBe(403);
  });

  it("400 bila jenis kiriman tidak dikenal", async () => {
    expect((await send({ kind: "lain", text: "halo" })).status).toBe(400);
  });

  it("harapan: 400 bila kosong atau lebih dari 500 karakter", async () => {
    expect((await send({ kind: "wish", text: "   " })).status).toBe(400);
    expect((await send({ kind: "wish", text: "a".repeat(501) })).status).toBe(400);
    expect(state.inserts).toHaveLength(0);
  });

  it("harapan: 201, teks dipangkas dan disimpan tanpa file", async () => {
    const id = state.project!.id;
    const res = await send({ kind: "wish", text: "  Semoga kita makin sabar.  " });
    expect(res.status).toBe(201);
    expect(state.inserts[0]).toEqual({ project_id: id, kind: "wish", text: "Semoga kita makin sabar.", path: null });
    expect(state.uploads).toHaveLength(0);
  });

  it("429 bila kuota jenis itu (10) penuh", async () => {
    state.count = 10;
    const res = await send({ kind: "wish", text: "halo" });
    expect(res.status).toBe(429);
  });

  it("tanda tangan: 400 bila bukan gambar, 413 bila lebih dari 1 MB", async () => {
    expect((await send({ kind: "signature", file: new Blob(["bukan"], { type: "image/png" }) })).status).toBe(400);
    expect((await send({ kind: "signature", file: new Blob([new Uint8Array(1024 * 1024 + 10)], { type: "image/png" }) })).status).toBe(413);
    expect(state.uploads).toHaveLength(0);
  });

  it("tanda tangan: 201, PNG ditulis ulang ke bucket privat di folder projek", async () => {
    const id = state.project!.id as string;
    const res = await send({ kind: "signature", file: await png() });
    expect(res.status).toBe(201);
    expect(state.uploads[0]?.path).toMatch(new RegExp(`^${id}/[0-9a-f-]{36}\\.png$`));
    expect(state.uploads[0]?.contentType).toBe("image/png");
    expect(state.inserts[0]).toMatchObject({ project_id: id, kind: "signature", path: state.uploads[0]?.path, text: null });
  });

  it("429 untuk kiriman ke-6 dari IP yang sama dalam semenit", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      state.project = activeProject();
      statuses.push((await send({ kind: "wish", text: `harapan ${i}` }, { ip: "192.168.7.7" })).status);
    }
    expect(statuses.slice(0, 5)).toEqual([201, 201, 201, 201, 201]);
    expect(statuses[5]).toBe(429);
  });
});
