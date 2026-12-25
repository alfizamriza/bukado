-- =====================================================================
-- Bukado — tahap 6: publish, slug lama (redirect 308), statistik kunjungan.
-- Jalankan setelah 20261225000005_editor.sql. Aman dijalankan ulang.
-- =====================================================================

-- ---------- Riwayat slug ----------
-- Slug lama tetap dialihkan ke slug baru (QR yang sudah dicetak tetap jalan).
-- Ikut terhapus saat projek dihapus.
create table if not exists public.project_slug_history (
  old_slug    text primary key check (old_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(old_slug) between 3 and 40),
  project_id  uuid not null references public.projects (id) on delete cascade,
  replaced_at timestamptz not null default now()
);
create index if not exists project_slug_history_project_idx on public.project_slug_history (project_id);

-- ---------- Kunjungan harian ----------
create table if not exists public.project_daily_views (
  project_id uuid not null references public.projects (id) on delete cascade,
  day        date not null,
  views      int  not null default 0 check (views >= 0),
  primary key (project_id, day)
);

-- ---------- publish_project ----------
-- Dipanggil server (service role) SETELAH user diautentikasi dan data
-- divalidasi penuh dengan skema template. Dalam satu transaksi:
--   kunci projek → cek pemilik & hak → slug (unik, slug lama ke riwayat)
--   → salin data ke published_data → mulai masa aktif di publish pertama.
-- Error memakai pesan kode agar server bisa menampilkan teks yang ramah.
create or replace function public.publish_project(
  p_project_id uuid,
  p_user_id    uuid,
  p_slug       text,
  p_data       jsonb
)
returns table (slug text, active_until timestamptz, is_lifetime boolean, first_publish boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.projects%rowtype;
  v_now timestamptz := now();
  v_first boolean;
  v_slug text := lower(p_slug);
begin
  select * into p from public.projects where id = p_project_id and user_id = p_user_id for update;
  if not found then raise exception 'not_found'; end if;
  if p.disabled_at is not null then raise exception 'disabled'; end if;

  -- Lewat publish_deadline tanpa publish: masa aktif sudah mulai di deadline.
  if not p.is_lifetime and p.active_until is null and p.pending_days > 0
     and p.publish_deadline is not null and p.publish_deadline < v_now then
    p.active_until := p.publish_deadline + make_interval(days => p.pending_days);
    p.pending_days := 0;
  end if;

  if not (p.is_lifetime
          or (p.active_until is not null and p.active_until > v_now)
          or (p.active_until is null and p.pending_days > 0)) then
    raise exception 'not_editable';
  end if;

  if v_slug is distinct from p.slug then
    if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_slug) not between 3 and 40 then
      raise exception 'slug_invalid';
    end if;
    -- Serialkan klaim slug yang sama dari dua projek sekaligus.
    perform pg_advisory_xact_lock(hashtext('bukado-slug:' || v_slug));
    if exists (select 1 from public.projects x where x.slug = v_slug and x.id <> p.id)
       or exists (select 1 from public.project_slug_history h where h.old_slug = v_slug and h.project_id <> p.id) then
      raise exception 'slug_taken';
    end if;
    -- Kembali ke slug lama milik sendiri: keluarkan dari riwayat.
    delete from public.project_slug_history h where h.old_slug = v_slug and h.project_id = p.id;
    if p.slug is not null then
      if (select count(*) from public.project_slug_history h where h.project_id = p.id) >= 5 then
        raise exception 'slug_limit';
      end if;
      insert into public.project_slug_history (old_slug, project_id) values (p.slug, p.id);
    end if;
    p.slug := v_slug;
  end if;

  v_first := p.first_published_at is null;
  if v_first then
    p.first_published_at := v_now;
    if p.is_lifetime then
      p.pending_days := 0;
    elsif p.active_until is null then
      p.active_until := v_now + make_interval(days => p.pending_days);
      p.pending_days := 0;
    end if;
  end if;

  p.purge_after := case when p.is_lifetime then null else p.active_until + interval '30 days' end;

  update public.projects
     set slug = p.slug,
         draft_slug = null,
         published_data = p_data,
         last_published_at = v_now,
         first_published_at = p.first_published_at,
         active_until = p.active_until,
         pending_days = p.pending_days,
         purge_after = p.purge_after
   where id = p.id;

  return query select p.slug, p.active_until, p.is_lifetime, v_first;
end;
$$;

-- ---------- increment_view ----------
create or replace function public.increment_view(p_project_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.project_daily_views (project_id, day, views)
  values (p_project_id, (now() at time zone 'Asia/Jakarta')::date, 1)
  on conflict (project_id, day) do update set views = public.project_daily_views.views + 1;
$$;

-- ---------- resolve_slug ----------
-- Dipakai Proxy sebelum halaman dirender agar slug lama dialihkan dengan
-- HTTP 308 sungguhan. Hanya mengembalikan slug tujuan (info yang memang publik
-- lewat redirect); tidak ada data projek lain.
create or replace function public.resolve_slug(p_slug text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select x.slug
    from public.project_slug_history h
    join public.projects x on x.id = h.project_id
   where h.old_slug = lower(p_slug) and x.slug is not null
   limit 1;
$$;

revoke all on function public.resolve_slug(text) from public;
grant execute on function public.resolve_slug(text) to anon, authenticated, service_role;

revoke all on function public.publish_project(uuid, uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public.increment_view(uuid) from public, anon, authenticated;
grant execute on function public.publish_project(uuid, uuid, text, jsonb) to service_role;
grant execute on function public.increment_view(uuid) to service_role;

-- ---------- Hak akses & RLS ----------
revoke all on table public.project_slug_history, public.project_daily_views from anon, authenticated;
grant select on table public.project_slug_history, public.project_daily_views to authenticated;
grant all on table public.project_slug_history, public.project_daily_views to service_role;

alter table public.project_slug_history enable row level security;
alter table public.project_daily_views enable row level security;

drop policy if exists "slug_history: pemilik baca" on public.project_slug_history;
create policy "slug_history: pemilik baca" on public.project_slug_history for select
  to authenticated using (
    exists (select 1 from public.projects x where x.id = project_id and x.user_id = (select auth.uid()))
    or (select public.is_admin())
  );

drop policy if exists "daily_views: pemilik baca" on public.project_daily_views;
create policy "daily_views: pemilik baca" on public.project_daily_views for select
  to authenticated using (
    exists (select 1 from public.projects x where x.id = project_id and x.user_id = (select auth.uid()))
    or (select public.is_admin())
  );
