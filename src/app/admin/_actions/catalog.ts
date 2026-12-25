"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { adminDbError, formBool, getAdminForAction, logAdmin, NOT_ADMIN, wibLocalToIso, type AdminActionState } from "@/lib/admin/server";
import { CATALOG_TAG } from "@/lib/catalog";
import { parseSpotifyTrack } from "@/lib/spotify";
import { createClient } from "@/lib/supabase/server";

/*
 * Tulis katalog memakai sesi admin (bukan secret key): RLS "admin kelola"
 * menjadi lapisan kedua setelah getAdminForAction().
 */

const slug = z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug: huruf kecil, angka, tanda -").max(40);
const optText = (max: number) => z.string().trim().max(max).transform((v) => v || null);
const int = (min: number, max: number) => z.coerce.number().int().min(min).max(max);

const templateSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(2).max(80),
  tagline: optText(120),
  description: optText(1000),
  category_id: z.string().uuid(),
  price_per_day: int(0, 10_000_000),
  lifetime_price: z.string().trim().transform((v, ctx) => {
    if (!v) return null;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0 || n > 100_000_000) ctx.addIssue({ code: "custom", message: "Harga Selamanya tidak valid." });
    return n;
  }),
  promo_percent: int(0, 90),
  sort_order: int(-1000, 1000),
  free_days: z.string().trim().transform((v, ctx) => {
    if (!v) return null;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > 3650) ctx.addIssue({ code: "custom", message: "Hari aktif gratis harus 1–3650 (kosong = selamanya)." });
    return n;
  }),
});

/** Musik demo: satu sumber saja — lagu pustaka ATAU link Spotify (keduanya kosong = musik bawaan). */
function parseDemoMusic(fd: FormData): { demo_music_id: string | null; demo_spotify: string | null } | { error: string } {
  const music = String(fd.get("demo_music_id") ?? "").trim();
  const link = String(fd.get("demo_spotify") ?? "").trim();
  if (music && !z.string().uuid().safeParse(music).success) return { error: "Lagu pustaka tidak valid." };
  let spotify: string | null = null;
  if (link) {
    spotify = parseSpotifyTrack(link);
    if (!spotify) return { error: "Link Spotify tidak valid. Contoh: https://open.spotify.com/track/…" };
  }
  if (music && spotify) return { error: "Pilih salah satu musik demo: lagu pustaka atau Spotify." };
  return { demo_music_id: music || null, demo_spotify: spotify };
}

export async function updateTemplate(_: AdminActionState, fd: FormData): Promise<AdminActionState> {
  const admin = await getAdminForAction();
  if (!admin) return NOT_ADMIN;
  const parsed = templateSchema.safeParse(Object.fromEntries(["id", "name", "tagline", "description", "category_id", "price_per_day", "lifetime_price", "promo_percent", "sort_order", "free_days"].map((k) => [k, fd.get(k) ?? ""])));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  const { id, ...rest } = parsed.data;
  const demo = parseDemoMusic(fd);
  if ("error" in demo) return { ok: false, error: demo.error };
  const patch = {
    ...rest,
    ...demo,
    promo_until: wibLocalToIso(fd.get("promo_until")),
    is_visible: formBool(fd, "is_visible"),
    is_featured: formBool(fd, "is_featured"),
    is_free: formBool(fd, "is_free"),
  };
  const supabase = await createClient();
  const { data, error } = await supabase.from("templates").update(patch).eq("id", id).select("id").maybeSingle();
  if (error || !data) return { ok: false, error: adminDbError(error?.message) };
  await logAdmin(admin.id, "template.update", "templates", id, patch);
  updateTag(CATALOG_TAG);
  return { ok: true, message: "Template disimpan." };
}

const categorySchema = z.object({
  slug,
  name: z.string().trim().min(2).max(60),
  description: optText(200),
  sort_order: int(-1000, 1000),
});

export async function saveCategory(_: AdminActionState, fd: FormData): Promise<AdminActionState> {
  const admin = await getAdminForAction();
  if (!admin) return NOT_ADMIN;
  const id = fd.get("id");
  const parsed = categorySchema.safeParse({ slug: fd.get("slug"), name: fd.get("name"), description: fd.get("description") ?? "", sort_order: fd.get("sort_order") || 0 });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  const row = { ...parsed.data, is_active: formBool(fd, "is_active") };
  const supabase = await createClient();
  if (typeof id === "string" && id) {
    if (!z.string().uuid().safeParse(id).success) return { ok: false, error: "Data tidak valid." };
    const { data, error } = await supabase.from("categories").update(row).eq("id", id).select("id").maybeSingle();
    if (error || !data) return { ok: false, error: adminDbError(error?.message) };
    await logAdmin(admin.id, "category.update", "categories", id, row);
  } else {
    const { data, error } = await supabase.from("categories").insert(row).select("id").single();
    if (error) return { ok: false, error: adminDbError(error.message) };
    await logAdmin(admin.id, "category.create", "categories", data.id, row);
  }
  updateTag(CATALOG_TAG);
  return { ok: true, message: "Kategori disimpan." };
}

export async function deleteCategory(_: AdminActionState, fd: FormData): Promise<AdminActionState> {
  const admin = await getAdminForAction();
  if (!admin) return NOT_ADMIN;
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) return { ok: false, error: "Data tidak valid." };
  const supabase = await createClient();
  // FK templates → categories "on delete restrict": kategori yang masih dipakai ditolak DB.
  const { data, error } = await supabase.from("categories").delete().eq("id", id.data).select("id").maybeSingle();
  if (error || !data) return { ok: false, error: adminDbError(error?.message) };
  await logAdmin(admin.id, "category.delete", "categories", id.data);
  updateTag(CATALOG_TAG);
  return { ok: true, message: "Kategori dihapus." };
}
