-- =====================================================================
-- Bukado — tahap 5: editor, gambar projek, musik latar.
-- Jalankan setelah 20261225000004_payments.sql. Aman dijalankan ulang.
-- =====================================================================

-- ---------- Projek boleh diedit? ----------
-- Boleh diedit selama punya hak akses: Selamanya, masa aktif berjalan, atau
-- masih menyimpan hari yang belum dimulai (sebelum publish). Bila lewat
-- publish_deadline tanpa publish, masa aktif dianggap mulai di deadline.
-- Sama persis dengan src/lib/projects/access.ts.
create or replace function public.project_editable(
  p_is_lifetime boolean,
  p_active_until timestamptz,
  p_pending_days int,
  p_publish_deadline timestamptz
) returns boolean
language sql
stable
set search_path = ''
as $$
  select p_is_lifetime
      or (p_active_until is not null and p_active_until > now())
      or (p_active_until is null and p_pending_days > 0
          and (p_publish_deadline is null
               or p_publish_deadline + make_interval(days => p_pending_days) > now()));
$$;

grant execute on function public.project_editable(boolean, timestamptz, int, timestamptz) to authenticated, service_role;

-- User hanya bisa mengubah isi projek yang sudah dibayar & masih aktif.
drop policy if exists "projects: pemilik ubah isi" on public.projects;
create policy "projects: pemilik ubah isi" on public.projects for update
  to authenticated
  using (
    user_id = (select auth.uid()) and disabled_at is null
    and public.project_editable(is_lifetime, active_until, pending_days, publish_deadline)
  )
  with check (
    user_id = (select auth.uid()) and disabled_at is null
    and public.project_editable(is_lifetime, active_until, pending_days, publish_deadline)
  );

-- ---------- Gambar projek ----------
-- File disimpan di bucket publik `project-images` dengan path
-- <project_id>/<uuid>.webp. Upload HANYA lewat server (service role) setelah
-- kepemilikan, hak edit, kuota, dan isi file diperiksa; klien tidak punya
-- izin tulis ke Storage.
create table if not exists public.project_images (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  path        text not null unique check (path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$'),
  bytes       int  not null check (bytes > 0),
  width       int  not null check (width > 0),
  height      int  not null check (height > 0),
  created_at  timestamptz not null default now()
);

create index if not exists project_images_project_idx on public.project_images (project_id, created_at);

-- ---------- Musik latar ----------
-- Dikelola admin (tahap 7). File di bucket publik `music`.
create table if not exists public.music_tracks (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 1 and 80),
  artist      text check (char_length(artist) <= 80),
  file_path   text not null unique check (char_length(file_path) between 1 and 200),
  is_active   boolean not null default true,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

drop trigger if exists music_tracks_set_updated_at on public.music_tracks;
create trigger music_tracks_set_updated_at before update on public.music_tracks
  for each row execute function public.set_updated_at();

-- ---------- Bucket Storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('project-images', 'project-images', true, 3145728, array['image/webp']),
  ('music', 'music', true, 10485760, array['audio/mpeg']),
  ('template-thumbnails', 'template-thumbnails', true, 2097152, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
-- Tidak ada policy INSERT/UPDATE/DELETE di storage.objects untuk anon/authenticated:
-- semua tulis lewat server dengan service role. Bucket publik tetap bisa dibaca via URL.

-- ---------- Hak akses ----------
revoke all on table public.project_images, public.music_tracks from anon, authenticated;
grant select on table public.project_images to authenticated;
grant select on table public.music_tracks to anon, authenticated;
grant insert, update, delete on table public.music_tracks to authenticated; -- RLS: admin
grant all on table public.project_images, public.music_tracks to service_role;

alter table public.project_images enable row level security;
alter table public.music_tracks enable row level security;

drop policy if exists "project_images: pemilik baca" on public.project_images;
create policy "project_images: pemilik baca" on public.project_images for select
  to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "music_tracks: publik baca yang aktif" on public.music_tracks;
create policy "music_tracks: publik baca yang aktif" on public.music_tracks for select
  to anon, authenticated using (is_active or (select public.is_admin()));

drop policy if exists "music_tracks: admin kelola" on public.music_tracks;
create policy "music_tracks: admin kelola" on public.music_tracks for all
  to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
