-- =====================================================================
-- Bukado — template "Photobooth Ulang Tahun" + strip photobooth dari
-- penerima kado. Aman dijalankan ulang.
--
-- Strip berisi wajah penerima → bucket PRIVAT. Tulis hanya lewat server
-- (service role) setelah akses kado, kuota, dan isi file diperiksa;
-- pemilik projek membaca lewat signed URL yang dibuat server.
-- =====================================================================

create table if not exists public.booth_strips (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects (id) on delete cascade,
  path        text not null unique check (path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'),
  bytes       int  not null check (bytes > 0),
  width       int  not null check (width > 0),
  height      int  not null check (height > 0),
  created_at  timestamptz not null default now()
);

create index if not exists booth_strips_project_idx on public.booth_strips (project_id, created_at desc);

revoke all on table public.booth_strips from anon, authenticated;
grant select on table public.booth_strips to authenticated;
grant all on table public.booth_strips to service_role;

alter table public.booth_strips enable row level security;

drop policy if exists "booth_strips: pemilik baca" on public.booth_strips;
create policy "booth_strips: pemilik baca" on public.booth_strips for select
  to authenticated using (
    exists (
      select 1 from public.projects p
      where p.id = booth_strips.project_id
        and (p.user_id = (select auth.uid()) or (select public.is_admin()))
    )
  );

-- Bucket privat (tanpa policy storage untuk anon/authenticated).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('booth-strips', 'booth-strips', false, 6291456, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

insert into public.templates
  (slug, component_key, category_id, name, tagline, description, price_per_day, lifetime_price, promo_percent, is_featured, sort_order)
values
  ('photobooth-ultah', 'photobooth-ultah', (select id from public.categories where slug = 'hadiah'),
   'Photobooth Ulang Tahun', 'Kaset, peta dunia, buku 3D, dan photobooth bersama',
   'Kado ulang tahun bergaya vintage maroon: buka dengan PIN, putar kaset lagu favorit kalian, jelajahi peta dunia penuh foto, balik buku kenangan 3D, lalu berfoto bersama di photobooth — strip gabungannya bisa diunduh pengirim dan penerima. Ditutup surat dari pengirim.',
   2000, 199000, 0, true, 6)
on conflict (slug) do nothing;
