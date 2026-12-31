import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { Suspense } from "react";
import { GiftNotice } from "@/components/gift/GiftNotice";
import { getCurrentUser } from "@/lib/auth";
import { publicEnv } from "@/lib/env";
import { projectAccess } from "@/lib/projects/access";
import { validateSlug } from "@/lib/slug";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeTemplateData } from "@/templates/editor-model";
import { templateFontVariables } from "@/templates/fonts";
import { getTemplateDefinition } from "@/templates/registry";

export const metadata: Metadata = {
  title: { absolute: "Ada kado untukmu · Bukado" },
  description: "Buka kado digital ini.",
  // Link hadiah bersifat pribadi: jangan diindeks mesin pencari.
  robots: { index: false, follow: false },
};

/**
 * Link hadiah publik. Selalu dibaca langsung dari DB (tanpa cache).
 * Slug lama sudah dialihkan 308 oleh Proxy sebelum halaman ini dirender.
 */
export default function GiftPage({ params }: PageProps<"/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-screen animate-pulse bg-lavender/40" aria-hidden="true" />}>
      <Gift params={params} />
    </Suspense>
  );
}

async function Gift({ params }: Pick<PageProps<"/[slug]">, "params">) {
  const { slug } = await params;
  const v = validateSlug(decodeURIComponent(slug));
  if (!v.ok) notFound();

  // Projek tidak bisa dibaca anon (RLS); server membaca kolom yang perlu saja.
  const db = createAdminClient();
  const { data: p } = await db
    .from("projects")
    .select("id, user_id, template_id, published_data, is_lifetime, active_until, pending_days, publish_deadline, first_published_at, disabled_at")
    .eq("slug", v.slug)
    .maybeSingle();
  if (!p) notFound();

  const access = projectAccess(p);

  if (access.state === "disabled") {
    return (
      <GiftNotice title="Link tidak tersedia">
        <p>Link hadiah ini sedang dinonaktifkan.</p>
      </GiftNotice>
    );
  }

  if (access.state === "expired") {
    const viewer = await getCurrentUser();
    const isOwner = viewer?.id === p.user_id;
    return (
      <GiftNotice
        title="Masa aktif telah berakhir"
        actions={
          isOwner ? (
            <Link href={`/dashboard/projek/${p.id}`} className="btn bg-white text-primary">
              Perpanjang
            </Link>
          ) : null
        }
      >
        <p>
          {isOwner
            ? "Masa aktif link ini sudah habis. Perpanjang supaya kadomu bisa dibuka lagi dengan link & QR yang sama."
            : "Kado di link ini sudah tidak bisa dibuka. Hubungi pengirimnya bila kamu merasa ini keliru."}
        </p>
      </GiftNotice>
    );
  }

  const { data: t } = await db.from("templates").select("component_key").eq("id", p.template_id).maybeSingle();
  const def = t ? getTemplateDefinition(t.component_key) : undefined;

  if (!p.published_data || !def) {
    // Masa aktif berjalan otomatis tetapi pemilik belum publish.
    return (
      <GiftNotice title="Segera hadir">
        <p>Kado ini sedang disiapkan. Coba buka lagi nanti, ya!</p>
      </GiftNotice>
    );
  }

  const data = normalizeTemplateData(def, p.published_data);
  let musicUrl: string | null = null;
  if (def.music && data.theme.music) {
    const { data: track } = await db.from("music_tracks").select("file_path").eq("id", data.theme.music).eq("is_active", true).maybeSingle();
    if (track) {
      const base = publicEnv().NEXT_PUBLIC_SUPABASE_URL.replace(/\/+$/, "");
      musicUrl = `${base}/storage/v1/object/public/music/${track.file_path.split("/").map(encodeURIComponent).join("/")}`;
    }
  }

  // Catat kunjungan setelah respons terkirim (tidak memperlambat halaman).
  after(async () => {
    const { error } = await createAdminClient().rpc("increment_view", { p_project_id: p.id });
    if (error) console.error("[views]", error.message);
  });

  const { Component } = def;
  return (
    <div className={`kado-pelanggan ${templateFontVariables}`}>
      <Component data={data} mode="live" musicUrl={musicUrl} giftSlug={v.slug} />
    </div>
  );
}
