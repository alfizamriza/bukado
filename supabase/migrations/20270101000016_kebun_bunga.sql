-- =====================================================================
-- Bukado — template "Kebun Bunga" + rekaman suara projek.
-- Jalankan setelah 20270101000015_metode_bayar.sql. Aman dijalankan ulang.
--
-- Isi:
--   1. Tabel project_audio & bucket project-audio (rekaman suara pembuat kado).
--   2. Rekaman suara ikut aturan hapus foto otomatis.
--   3. Baris template Kebun Bunga di katalog.
-- File ini TIDAK mengubah atau menghapus data yang sudah ada.
-- =====================================================================

-- ---------- 1. Rekaman suara ----------
-- Path: <project_id>/<uuid>.wav. Upload HANYA lewat server (service role)
-- setelah kepemilikan, hak edit, kuota, dan isi file diperiksa.
create table if not exists public.project_audio (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  path        text not null unique check (path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.wav$'),
  bytes       int  not null check (bytes > 0),
  seconds     int  not null check (seconds between 1 and 120),
  created_at  timestamptz not null default now()
);

create index if not exists project_audio_project_idx on public.project_audio (project_id, created_at);

revoke all on table public.project_audio from anon, authenticated;
grant select on table public.project_audio to authenticated;
grant all on table public.project_audio to service_role;

alter table public.project_audio enable row level security;

drop policy if exists "project_audio: pemilik baca" on public.project_audio;
create policy "project_audio: pemilik baca" on public.project_audio for select
  to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-audio', 'project-audio', true, 4194304, array['audio/wav'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------- 2. Ikut hapus otomatis ----------
create or replace view public.project_media_files
with (security_invoker = true)
as
  select project_id, 'project-images'::text as bucket, id, path, bytes, created_at from public.project_images
  union all
  select project_id, 'booth-strips', id, path, bytes, created_at from public.booth_strips
  union all
  select project_id, 'janji-signatures', id, path, 0, created_at from public.janji_responses where path is not null
  union all
  select project_id, 'project-audio', id, path, bytes, created_at from public.project_audio;

revoke all on table public.project_media_files from public, anon, authenticated;
grant select on table public.project_media_files to service_role;

-- Sama dengan versi sebelumnya; pola URL kini juga mengenali rekaman suara.
create or replace function public.claim_media_purge(p_project_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.projects%rowtype;
  v_now timestamptz := clock_timestamp();
  v_at timestamptz;
  v_pattern text := '(?<!\\)"https?://[^"\\\s]+/storage/v1/object/public/project-(?:images|audio)/' || p_project_id::text || '/[0-9a-f-]+\.(?:webp|wav)"';
  v_files bigint;
  v_bytes bigint;
begin
  select * into p from public.projects where id = p_project_id for update;
  if not found then return false; end if;
  v_at := public.project_purge_at(p);
  if v_at is null or v_at > v_now then return false; end if;
  if exists (select 1 from public.orders o where o.project_id = p.id and o.status = 'pending' and o.expires_at > v_now) then
    return false;
  end if;

  select count(*), coalesce(sum(f.bytes), 0) into v_files, v_bytes
    from public.project_media_files f
   where f.project_id = p.id and f.created_at > coalesce(p.media_purged_at, '-infinity'::timestamptz);
  if v_files = 0 then return false; end if;

  update public.projects
     set draft_data = regexp_replace(p.draft_data::text, v_pattern, '""', 'g')::jsonb,
         published_data = case when p.published_data::text ~ v_pattern then null else p.published_data end,
         media_purged_at = v_now
   where id = p.id;

  insert into public.admin_audit_logs (action, target_table, target_id, payload)
  values ('project.purge_media', 'projects', p.id::text, jsonb_build_object('files', v_files, 'bytes', v_bytes, 'retention_days', p.retention_days));
  return true;
end;
$$;

revoke all on function public.claim_media_purge(uuid) from public, anon, authenticated;
grant execute on function public.claim_media_purge(uuid) to service_role;

-- ---------- 3. Katalog ----------
-- Harga bisa diubah di Admin → Template.
insert into public.templates
  (slug, component_key, category_id, name, tagline, description, price_per_day, lifetime_price, promo_percent, is_featured, sort_order)
values
  ('kebun-bunga', 'kebun-bunga', (select id from public.categories where slug = 'hadiah'),
   'Kebun Bunga', 'Menelusuri taman 3D berbentuk hati, dari surat sampai foto berdua',
   'Kado yang dijelajahi dengan menggulir layar: taman bunga berbentuk hati, lalu kamera masuk ke sela-sela bunga dan menemukan surat yang tertulis sendiri, buket rangkaianmu, polaroid kenangan, rekaman suaramu, dan playlist untuknya. Di ujung kebun, kelopak beterbangan dan membentuk foto kalian berdua.',
   2000, 199000, 0, true, 9)
on conflict (slug) do nothing;
