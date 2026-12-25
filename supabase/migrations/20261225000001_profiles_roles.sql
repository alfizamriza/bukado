-- =====================================================================
-- Bukado — Tahap 2: profil user & role
-- Jalankan di Supabase: SQL Editor → tempel seluruh file → Run
-- (atau `npx supabase db push` bila memakai Supabase CLI).
-- =====================================================================

-- ---------- Enum role ----------
do $$ begin
  create type public.user_role as enum ('user', 'admin');
exception when duplicate_object then null; end $$;

-- ---------- Fungsi bantu updated_at ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------- Tabel profiles ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text check (char_length(full_name) <= 120),
  avatar_url  text check (char_length(avatar_url) <= 1000),
  role        public.user_role not null default 'user',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.profiles is 'Satu baris per user. Kolom role hanya bisa diubah lewat SQL/secret key.';

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------- Buat profil otomatis saat user daftar ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), 120),
    left(coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture'), 1000)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- is_admin(): dipakai kebijakan RLS & pengecekan server ----------
-- security definer agar tidak terjadi rekursi RLS saat membaca profiles.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ---------- Hak akses kolom ----------
-- User hanya boleh mengubah nama & avatar. Kolom role TIDAK bisa diubah
-- dari aplikasi (anon/authenticated), sekalipun lewat API langsung.
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (full_name, avatar_url) on table public.profiles to authenticated;

-- ---------- RLS ----------
alter table public.profiles enable row level security;

drop policy if exists "profiles: baca milik sendiri" on public.profiles;
create policy "profiles: baca milik sendiri"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

drop policy if exists "profiles: admin baca semua" on public.profiles;
create policy "profiles: admin baca semua"
  on public.profiles for select
  to authenticated
  using ((select public.is_admin()));

drop policy if exists "profiles: ubah milik sendiri" on public.profiles;
create policy "profiles: ubah milik sendiri"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Tidak ada kebijakan insert/delete: profil dibuat oleh trigger,
-- dihapus otomatis saat akun auth dihapus (on delete cascade).

-- ---------- Profil untuk user yang sudah ada sebelum migrasi ----------
insert into public.profiles (id, full_name, avatar_url)
select
  u.id,
  left(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'), 120),
  left(coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture'), 1000)
from auth.users u
on conflict (id) do nothing;

-- =====================================================================
-- Menjadikan admin (jalankan manual di SQL Editor, ganti email):
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'email-kamu@contoh.com');
-- =====================================================================
