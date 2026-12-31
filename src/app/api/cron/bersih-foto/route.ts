import { createHash, timingSafeEqual } from "node:crypto";
import { photoPurgeEnv } from "@/lib/env.server";
import { runMediaPurge } from "@/lib/projects/purge";

export const maxDuration = 60;

const digest = (s: string) => createHash("sha256").update(s).digest();

/** Dipanggil Vercel Cron sekali sehari (vercel.json) dengan `Authorization: Bearer <CRON_SECRET>`. */
export async function GET(request: Request) {
  const { secret, enabled } = photoPurgeEnv();
  if (!secret) return Response.json({ error: "CRON_SECRET belum diisi." }, { status: 503 });
  const given = request.headers.get("authorization") ?? "";
  if (!timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) return Response.json({ error: "Akses ditolak." }, { status: 401 });

  try {
    const report = await runMediaPurge(enabled);
    console.log("[foto]", JSON.stringify(report));
    return Response.json(report, { status: report.gagal ? 500 : 200 });
  } catch (err) {
    console.error("[foto]", err instanceof Error ? err.message : err);
    return Response.json({ error: "Tugas gagal. Lihat log server." }, { status: 500 });
  }
}
