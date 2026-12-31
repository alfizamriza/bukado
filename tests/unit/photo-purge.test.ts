import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const PAST = "2026-12-01T00:00:00.000Z";
const NOW = Date.parse("2026-12-31T00:00:00.000Z");
const row = (id: string, over: Record<string, unknown> = {}) => ({
  project_id: id,
  user_id: "u",
  template_id: "t",
  title: "Kado",
  expired_at: PAST,
  purge_at: "2026-12-08T00:00:00.000Z",
  notice_at: null as string | null,
  awaiting_payment: false,
  files: 1,
  bytes: 100,
  ...over,
});

const state = {
  rows: [] as ReturnType<typeof row>[],
  files: [] as { bucket: string; id: string; path: string }[],
  claimed: [] as string[],
  removed: [] as string[],
  deleted: [] as string[],
  updates: [] as Record<string, unknown>[],
  storageError: null as { message: string } | null,
  smtp: false,
  mail: { ok: true } as { ok: boolean; error?: string; rejected?: true },
  mails: [] as string[],
};

vi.mock("@/lib/email/send", () => ({
  sendEmail: async (_to: unknown, content: { subject: string }) => {
    state.mails.push(content.subject);
    return state.mail;
  },
}));
vi.mock("@/lib/env.server", async (original) => ({ ...(await original<object>()), smtpEnv: () => (state.smtp ? {} : null) }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    rpc: async (fn: string, args: { p_project_id?: string }) => {
      if (fn === "list_media_purge") return { data: state.rows, error: null };
      if (fn === "claim_media_purge") return { data: Boolean(state.claimed.push(args.p_project_id!)), error: null };
      return { data: state.files, error: null };
    },
    storage: {
      from: () => ({
        remove: async (paths: string[]) => {
          if (!state.storageError) state.removed.push(...paths);
          return { error: state.storageError };
        },
      }),
    },
    auth: { admin: { getUserById: async () => ({ data: { user: { email: "a@contoh.test" } }, error: null }) } },
    from: () => {
      const q = {
        select: () => q,
        eq: () => q,
        is: () => q,
        update: (v: Record<string, unknown>) => (state.updates.push(v), q),
        delete: () => ({ in: async (_c: string, ids: string[]) => (state.deleted.push(...ids), { error: null }) }),
        maybeSingle: async () => ({ data: { name: "Kolam Tenang", full_name: "Raka" } }),
        then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: [{ id: "x" }], error: null }).then(ok),
      };
      return q;
    },
  }),
}));

import { GET } from "@/app/api/cron/bersih-foto/route";
import { photoNoticeEmail } from "@/lib/email/photo-notice";
import { runMediaPurge } from "@/lib/projects/purge";
import { photoStatus, purgeDateAfterNotice } from "@/lib/projects/retention";

beforeEach(() => {
  Object.assign(state, { rows: [], files: [], claimed: [], removed: [], deleted: [], updates: [], storageError: null, smtp: false, mail: { ok: true }, mails: [] });
  vi.unstubAllEnvs();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "log").mockImplementation(() => {});
});

describe("runMediaPurge", () => {
  it("mode catat tidak menghapus dan tidak mengirim email", async () => {
    state.smtp = true;
    state.rows = [row("a", { notice_at: PAST }), row("b")];
    state.files = [{ bucket: "project-images", id: "1", path: "a/1.webp" }];
    expect(await runMediaPurge(false, NOW)).toMatchObject({ mode: "catat", berakhir: 2, siapDihapus: 1, projek: 0, file: 0 });
    expect([state.claimed, state.removed, state.mails, state.updates]).toEqual([[], [], [], []]);
  });

  it("hanya menghapus yang sudah waktunya dan tidak menunggu pembayaran", async () => {
    state.rows = [row("a"), row("b", { awaiting_payment: true }), row("c", { purge_at: "2027-01-02T00:00:00.000Z" })];
    state.files = [
      { bucket: "project-images", id: "1", path: "a/1.webp" },
      { bucket: "booth-strips", id: "2", path: "a/2.jpg" },
    ];
    expect(await runMediaPurge(true, NOW)).toMatchObject({ projek: 1, file: 2, gagal: 0 });
    expect(state.claimed).toEqual(["a"]);
    expect(state.deleted).toEqual(["1", "2"]);
  });

  it("dengan email aktif, pemilik diberi tahu dulu sebelum dihapus", async () => {
    state.smtp = true;
    state.rows = [row("a"), row("b", { notice_at: PAST })];
    expect(await runMediaPurge(true, NOW)).toMatchObject({ projek: 1, email: 1 });
    expect(state.claimed).toEqual(["b"]);
    expect(state.mails).toHaveLength(1);
  });

  it("email gagal: tandanya dibatalkan dan sisanya menunggu besok", async () => {
    state.smtp = true;
    state.mail = { ok: false, error: "x" };
    state.rows = [row("a"), row("b")];
    expect(await runMediaPurge(true, NOW)).toMatchObject({ email: 0, gagal: 1 });
    expect(state.mails).toHaveLength(1);
    expect(state.updates.at(-1)).toEqual({ purge_notice_at: null });
  });

  it("Storage gagal: baris tetap ada supaya dicoba lagi", async () => {
    state.storageError = { message: "down" };
    state.files = [{ bucket: "project-images", id: "1", path: "a/1.webp" }];
    expect(await runMediaPurge(true, NOW)).toMatchObject({ file: 0, gagal: 1 });
    expect(state.deleted).toEqual([]);
  });
});

describe("GET /api/cron/bersih-foto", () => {
  const call = (auth?: string) => GET(new Request("https://contoh.test/api/cron/bersih-foto", { headers: auth ? { authorization: auth } : {} }));
  it("menolak tanpa kunci yang benar", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("Bearer ")).status).toBe(503);
    vi.stubEnv("CRON_SECRET", "rahasia-untuk-tes-saja");
    expect((await call()).status).toBe(401);
    expect((await call("Bearer salah")).status).toBe(401);
  });
  it("bawaannya hanya mencatat", async () => {
    vi.stubEnv("CRON_SECRET", "rahasia-untuk-tes-saja");
    vi.stubEnv("PHOTO_PURGE_ENABLED", "");
    state.rows = [row("a")];
    const res = await call("Bearer rahasia-untuk-tes-saja");
    expect(await res.json()).toMatchObject({ mode: "catat", siapDihapus: 1 });
    expect(state.claimed).toEqual([]);
  });
});

describe("photoStatus", () => {
  const p = { retention_days: 7, purge_notice_at: null, media_purged_at: null };
  const expired = { state: "expired", activeUntil: PAST } as const;
  it("menghitung tanggal hapus, termasuk email yang terlambat", () => {
    expect(photoStatus(expired, p, false)).toEqual({ kind: "scheduled", at: "2026-12-08T00:00:00.000Z" });
    expect(photoStatus(expired, { ...p, purge_notice_at: "2026-12-10T00:00:00.000Z" }, false)).toEqual({ kind: "scheduled", at: "2026-12-13T00:00:00.000Z" });
    expect(purgeDateAfterNotice("2026-12-08T00:00:00.000Z", NOW)).toBe("2027-01-03T00:00:00.000Z");
  });
  it("membedakan sudah dihapus dan perlu unggah ulang", () => {
    const purged = { ...p, media_purged_at: "2026-12-09T00:00:00.000Z" };
    expect(photoStatus(expired, purged, true)).toEqual({ kind: "purged", at: purged.media_purged_at });
    const active = { state: "active", activeUntil: "2027-02-01T00:00:00.000Z", autoStarted: false } as const;
    expect(photoStatus(active, purged, true)).toEqual({ kind: "reupload" });
    expect(photoStatus(active, purged, false)).toBeNull();
    expect(photoStatus(active, p, true)).toBeNull();
  });
});

describe("photoNoticeEmail", () => {
  it("memuat tanggal, tautan projek, dan meloloskan judul dengan aman", () => {
    const m = photoNoticeEmail({ customerName: null, projectTitle: "<b>Kado</b>", templateName: "Kolam", expiredLabel: "1 Des 2026", purgeLabel: "8 Des 2026", projectId: "abc", siteUrl: "https://contoh.test" });
    expect(m.html).not.toContain("<b>Kado</b>");
    for (const body of [m.html, m.text]) for (const s of ["Halo Pelanggan,", "8 Des 2026", "https://contoh.test/dashboard/projek/abc"]) expect(body).toContain(s);
  });
});
