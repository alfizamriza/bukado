-- =====================================================================
-- Bukado — template "Janji Tahun Baru" + kiriman penerima kado
-- (tanda tangan & harapan 2027). Aman dijalankan ulang.
--
-- Tulis hanya lewat server (service role) setelah akses kado, kuota, dan
-- isi kiriman diperiksa; pemilik projek membaca lewat dashboard (RLS) dan
-- signed URL yang dibuat server untuk file tanda tangan.
-- =====================================================================

create table if not exists public.janji_responses (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects (id) on delete cascade,
  kind        text not null check (kind in ('signature', 'wish')),
  path        text unique check (path is null or path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.png$'),
  text        text check (text is null or char_length(text) between 1 and 500),
  created_at  timestamptz not null default now(),
  constraint janji_responses_shape check (
    (kind = 'signature' and path is not null and text is null)
    or (kind = 'wish' and text is not null and path is null)
  )
);

create index if not exists janji_responses_project_idx on public.janji_responses (project_id, kind, created_at desc);

revoke all on table public.janji_responses from anon, authenticated;
grant select on table public.janji_responses to authenticated;
grant all on table public.janji_responses to service_role;

alter table public.janji_responses enable row level security;

drop policy if exists "janji_responses: pemilik baca" on public.janji_responses;
create policy "janji_responses: pemilik baca" on public.janji_responses for select
  to authenticated using (
    exists (
      select 1 from public.projects p
      where p.id = janji_responses.project_id
        and (p.user_id = (select auth.uid()) or (select public.is_admin()))
    )
  );

-- Bucket privat (tanpa policy storage untuk anon/authenticated).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('janji-signatures', 'janji-signatures', false, 1048576, array['image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

insert into public.templates
  (slug, component_key, category_id, name, tagline, description, price_per_day, lifetime_price, promo_percent, is_featured, sort_order)
values
  ('janji-tahun-baru', 'janji-tahun-baru', (select id from public.categories where slug = 'hadiah'),
   'Janji Tahun Baru', 'Kembang api, surat bertanda tangan, dan rak buku kenangan 2026',
   'Kado tahun baru untuk pasangan: dibuka dengan lorong cahaya dan kembang api, surat yang ditandatangani kalian berdua, kuil malam dengan kembang api di balik atapnya, rak buku kenangan satu buku per bulan, lalu harapan 2027 dari penerima. Tanda tangan dan harapannya tersimpan di dashboard pengirim.',
   1500, 149000, 0, true, 7)
on conflict (slug) do nothing;
