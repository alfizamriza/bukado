-- =====================================================================
-- Bukado — hapus foto otomatis setelah masa aktif berakhir.
-- Jalankan setelah 20261228000013_benang_restu.sql. Aman dijalankan ulang.
--
-- Aturan:
--   * Projek & pesanan yang sudah ada saat file ini dijalankan: 30 hari.
--   * Yang dibuat sesudahnya: 7 hari. Perpanjangan memakai aturan pesanannya.
--   * Selamanya dan projek yang dinonaktifkan admin tidak pernah dihapus fotonya.
-- File ini TIDAK menghapus foto. Penghapusan dijalankan /api/cron/bersih-foto,
-- dan hanya bila PHOTO_PURGE_ENABLED=true (lihat docs/panduan-hapus-foto.md).
-- =====================================================================

-- ---------- Kolom ----------
-- Default 30 mengisi baris lama; default 7 berlaku untuk baris berikutnya.
alter table public.projects add column if not exists retention_days int not null default 30 check (retention_days between 1 and 365);
alter table public.projects alter column retention_days set default 7;
alter table public.orders add column if not exists retention_days int not null default 30 check (retention_days between 1 and 365);
alter table public.orders alter column retention_days set default 7;

-- Kapan email peringatan dikirim (dikosongkan lagi saat masa aktif berubah).
alter table public.projects add column if not exists purge_notice_at timestamptz;
-- Kapan foto terakhir dihapus. File yang diunggah sebelum waktu ini boleh dibuang.
alter table public.projects add column if not exists media_purged_at timestamptz;

-- ---------- purge_after selalu mengikuti retention_days ----------
-- publish_project, apply_paid_order, dan admin_extend_project menulis
-- "active_until + 30 hari"; trigger ini yang menentukan nilai akhirnya.
create or replace function public.set_project_purge_after()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.purge_after := case
    when new.is_lifetime or new.active_until is null then null
    else new.active_until + make_interval(days => new.retention_days)
  end;
  if tg_op = 'UPDATE' and (new.active_until is distinct from old.active_until or new.is_lifetime <> old.is_lifetime) then
    new.purge_notice_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists projects_set_purge_after on public.projects;
create trigger projects_set_purge_after
  before insert or update of active_until, is_lifetime, retention_days, purge_after on public.projects
  for each row execute function public.set_project_purge_after();

-- Pesanan lunas membawa aturan yang disetujui pembeli saat pesanan dibuat.
create or replace function public.apply_order_retention()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.projects set retention_days = new.retention_days where id = new.project_id;
  return null;
end;
$$;

drop trigger if exists orders_apply_retention on public.orders;
create trigger orders_apply_retention
  after update of status on public.orders
  for each row when (new.status = 'paid' and old.status is distinct from 'paid')
  execute function public.apply_order_retention();

-- ---------- Jadwal ----------
-- Kapan masa aktif berakhir, termasuk yang mulai otomatis di publish_deadline.
create or replace function public.project_expires_at(p public.projects)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select case
    when p.is_lifetime then null
    when p.active_until is not null then p.active_until
    when p.pending_days > 0 then p.publish_deadline + make_interval(days => p.pending_days)
  end;
$$;

-- Kapan foto boleh dihapus. Email yang terlambat dikirim tetap memberi 3 hari.
create or replace function public.project_purge_at(p public.projects)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select case when p.disabled_at is null then
    greatest(public.project_expires_at(p) + make_interval(days => p.retention_days),
             p.purge_notice_at + interval '3 days')
  end
  where public.project_expires_at(p) is not null;
$$;

-- Semua file foto yang tersimpan, dari tiga bucket.
create or replace view public.project_media_files
with (security_invoker = true)
as
  select project_id, 'project-images'::text as bucket, id, path, bytes, created_at from public.project_images
  union all
  select project_id, 'booth-strips', id, path, bytes, created_at from public.booth_strips
  union all
  select project_id, 'janji-signatures', id, path, 0, created_at from public.janji_responses where path is not null;

-- ---------- list_media_purge ----------
-- Projek yang masa aktifnya sudah berakhir dan fotonya masih tersimpan.
create or replace function public.list_media_purge(p_limit int default 200)
returns table (project_id uuid, user_id uuid, template_id uuid, title text, expired_at timestamptz, purge_at timestamptz,
               notice_at timestamptz, awaiting_payment boolean, files bigint, bytes bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.user_id, p.template_id, p.title, public.project_expires_at(p), public.project_purge_at(p), p.purge_notice_at,
         exists (select 1 from public.orders o where o.project_id = p.id and o.status = 'pending' and o.expires_at > now()),
         m.files, m.bytes
    from public.projects p
    cross join lateral (
      select count(*) as files, coalesce(sum(f.bytes), 0)::bigint as bytes
        from public.project_media_files f
       where f.project_id = p.id and f.created_at > coalesce(p.media_purged_at, '-infinity'::timestamptz)
    ) m
   where not p.is_lifetime and p.disabled_at is null
     and public.project_expires_at(p) <= now()
     and m.files > 0
   order by public.project_purge_at(p)
   limit least(greatest(p_limit, 1), 1000);
$$;

-- ---------- claim_media_purge ----------
-- Kunci projek, periksa ulang syaratnya, lalu lepaskan foto dari isi projek.
-- true = file yang ada sekarang boleh dibuang. Teks kado tetap di draf. Data
-- tayang yang memakai foto dikosongkan supaya kado tidak tampil dengan gambar
-- rusak setelah diperpanjang; pemilik mengunggah ulang lalu Publish.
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
  v_pattern text := '(?<!\\)"https?://[^"\\\s]+/storage/v1/object/public/project-images/' || p_project_id::text || '/[0-9a-f-]+\.webp"';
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

-- ---------- list_purged_files ----------
-- File yang sudah dilepas dari projek tetapi belum dibuang. Dibaca ulang tiap
-- hari, jadi kegagalan Storage dicoba lagi. Unggahan baru tidak pernah ikut.
create or replace function public.list_purged_files(p_limit int default 100)
returns table (bucket text, id uuid, path text)
language sql
stable
security definer
set search_path = ''
as $$
  select f.bucket, f.id, f.path
    from public.project_media_files f
    join public.projects p on p.id = f.project_id
   where f.created_at <= p.media_purged_at
   order by f.created_at
   limit least(greatest(p_limit, 1), 500);
$$;

-- ---------- Hak akses: hanya server ----------
revoke all on table public.project_media_files from public, anon, authenticated;
grant select on table public.project_media_files to service_role;
revoke all on function public.set_project_purge_after() from public, anon, authenticated;
revoke all on function public.apply_order_retention() from public, anon, authenticated;
revoke all on function public.project_expires_at(public.projects) from public, anon, authenticated;
revoke all on function public.project_purge_at(public.projects) from public, anon, authenticated;
revoke all on function public.list_media_purge(int) from public, anon, authenticated;
revoke all on function public.claim_media_purge(uuid) from public, anon, authenticated;
revoke all on function public.list_purged_files(int) from public, anon, authenticated;
grant execute on function public.list_media_purge(int) to service_role;
grant execute on function public.claim_media_purge(uuid) to service_role;
grant execute on function public.list_purged_files(int) to service_role;
