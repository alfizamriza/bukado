-- =====================================================================
-- Bukado — Tahap 3: katalog (kategori & template) + data awal
-- Jalankan di Supabase SQL Editor setelah migrasi 0001 dan 0002.
-- =====================================================================

-- ---------- Kategori ----------
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 40),
  name        text not null check (char_length(name) between 2 and 60),
  description text check (char_length(description) <= 200),
  sort_order  int  not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

drop trigger if exists categories_set_updated_at on public.categories;
create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- ---------- Template ----------
create table if not exists public.templates (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  -- kunci ke registry komponen React di src/templates/registry.ts
  component_key   text not null unique check (char_length(component_key) <= 60),
  category_id     uuid not null references public.categories (id) on delete restrict,
  name            text not null check (char_length(name) between 2 and 80),
  tagline         text check (char_length(tagline) <= 120),
  description     text check (char_length(description) <= 1000),
  -- path di bucket template-thumbnails; null = pakai thumbnail bawaan komponen
  thumbnail_path  text check (char_length(thumbnail_path) <= 300),
  price_per_day   int  not null check (price_per_day >= 0),
  lifetime_price  int  check (lifetime_price is null or lifetime_price >= 0),
  promo_percent   int  not null default 0 check (promo_percent between 0 and 90),
  promo_until     timestamptz,
  is_visible      boolean not null default true,
  is_featured     boolean not null default false,
  sort_order      int  not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists templates_category_idx on public.templates (category_id);
create index if not exists templates_visible_idx on public.templates (is_visible, sort_order);

drop trigger if exists templates_set_updated_at on public.templates;
create trigger templates_set_updated_at
  before update on public.templates
  for each row execute function public.set_updated_at();

-- ---------- Hak akses ----------
revoke all on table public.categories, public.templates from anon, authenticated;
grant select on table public.categories, public.templates to anon, authenticated;
grant insert, update, delete on table public.categories, public.templates to authenticated; -- dibatasi RLS: admin saja
grant all on table public.categories, public.templates to service_role;

-- ---------- RLS ----------
alter table public.categories enable row level security;
alter table public.templates  enable row level security;

drop policy if exists "categories: publik baca yang aktif" on public.categories;
create policy "categories: publik baca yang aktif"
  on public.categories for select
  to anon, authenticated
  using (is_active or (select public.is_admin()));

drop policy if exists "categories: admin kelola" on public.categories;
create policy "categories: admin kelola"
  on public.categories for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Template tampil bila template-nya tampil DAN kategorinya aktif.
drop policy if exists "templates: publik baca yang tampil" on public.templates;
create policy "templates: publik baca yang tampil"
  on public.templates for select
  to anon, authenticated
  using (
    (is_visible and exists (select 1 from public.categories c where c.id = category_id and c.is_active))
    or (select public.is_admin())
  );

drop policy if exists "templates: admin kelola" on public.templates;
create policy "templates: admin kelola"
  on public.templates for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- is_admin() dipanggil oleh peran anon di kebijakan di atas.
grant execute on function public.is_admin() to anon;

-- ---------- Data awal ----------
insert into public.categories (slug, name, description, sort_order) values
  ('undangan', 'Undangan Digital', 'Pernikahan, lamaran, syukuran, dan acara lainnya.', 1),
  ('ucapan',   'Kartu Ucapan',     'Ulang tahun, wisuda, terima kasih, dan selamat.', 2),
  ('hadiah',   'Hadiah Digital',   'Kejutan romantis, anniversary, dan pesan rindu.', 3)
on conflict (slug) do nothing;

insert into public.templates
  (slug, component_key, category_id, name, tagline, description, price_per_day, lifetime_price, promo_percent, is_featured, sort_order)
values
  ('janji-senja', 'janji-senja', (select id from public.categories where slug = 'undangan'),
   'Janji Senja', 'Undangan pernikahan bernuansa senja yang hangat',
   'Sampul "Buka Undangan", profil mempelai, detail akad & resepsi dengan tombol peta, hitung mundur, galeri, kisah singkat, dan amplop digital.',
   2000, 249000, 0, true, 1),
  ('tiup-lilin', 'tiup-lilin', (select id from public.categories where slug = 'ucapan'),
   'Tiup Lilin', 'Kartu ulang tahun dengan kue yang bisa ditiup',
   'Kue interaktif dengan lilin yang bisa ditiup, hujan konfeti, ucapan dengan efek ketik, galeri polaroid, dan linimasa kenangan.',
   1500, 149000, 20, true, 2),
  ('kotak-rindu', 'kotak-rindu', (select id from public.categories where slug = 'hadiah'),
   'Kotak Rindu', 'Hadiah digital penuh kejutan untuk orang tersayang',
   'Kado yang bisa dibuka, surat dengan efek ketik, galeri, buket bunga yang bisa dirangkai, pertanyaan manis, dan hitung mundur ke hari spesial.',
   1500, 179000, 0, true, 3)
on conflict (slug) do nothing;
