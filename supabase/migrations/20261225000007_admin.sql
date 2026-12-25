-- =====================================================================
-- Bukado — Tahap 7: dashboard admin
-- Jalankan di Supabase SQL Editor setelah migrasi 0006. Aman dijalankan ulang.
--
-- Semua aksi admin berjalan di server: requireAdmin() (role dari DB) → validasi
-- → fungsi di bawah lewat SECRET KEY. Fungsi ini TIDAK bisa dipanggil user.
-- =====================================================================

-- ---------- Log audit aksi admin ----------
create table if not exists public.admin_audit_logs (
  id           bigserial primary key,
  admin_id     uuid references public.profiles (id) on delete set null,
  action       text not null check (char_length(action) between 1 and 60),
  target_table text not null check (char_length(target_table) between 1 and 60),
  target_id    text check (char_length(target_id) <= 100),
  payload      jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);

create index if not exists admin_audit_logs_created_idx on public.admin_audit_logs (created_at desc);

revoke all on table public.admin_audit_logs from anon, authenticated;
grant select on table public.admin_audit_logs to authenticated; -- RLS: admin saja
grant all on table public.admin_audit_logs to service_role;
grant usage, select on sequence public.admin_audit_logs_id_seq to service_role;

alter table public.admin_audit_logs enable row level security;
drop policy if exists "audit: admin baca" on public.admin_audit_logs;
create policy "audit: admin baca" on public.admin_audit_logs for select
  to authenticated using ((select public.is_admin()));

-- Pastikan pemanggil benar-benar admin (pertahanan berlapis di atas requireAdmin()).
create or replace function public.assert_admin(p_admin_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles where id = p_admin_id and role = 'admin') then
    raise exception 'not_admin' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.assert_admin(uuid) from public, anon, authenticated;
grant execute on function public.assert_admin(uuid) to service_role;

-- =====================================================================
-- admin_set_project_disabled — nonaktifkan / aktifkan link.
-- =====================================================================
create or replace function public.admin_set_project_disabled(
  p_admin_id   uuid,
  p_project_id uuid,
  p_disabled   boolean,
  p_reason     text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin(p_admin_id);
  if p_disabled and (p_reason is null or char_length(btrim(p_reason)) < 3) then
    raise exception 'reason_required' using errcode = 'P0001';
  end if;

  update public.projects
     set disabled_at = case when p_disabled then coalesce(disabled_at, now()) else null end,
         disabled_reason = case when p_disabled then left(btrim(p_reason), 300) else null end
   where id = p_project_id;
  if not found then
    raise exception 'not_found' using errcode = 'P0001';
  end if;

  insert into public.admin_audit_logs (admin_id, action, target_table, target_id, payload)
  values (p_admin_id, case when p_disabled then 'project.disable' else 'project.enable' end,
          'projects', p_project_id::text, jsonb_build_object('reason', p_reason));
end;
$$;

revoke all on function public.admin_set_project_disabled(uuid, uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.admin_set_project_disabled(uuid, uuid, boolean, text) to service_role;

-- =====================================================================
-- admin_extend_project — perpanjang manual (tanpa order). Aturan sama
-- dengan apply_paid_order: belum berjalan → hari disimpan; masih aktif →
-- ditambah ke tanggal berakhir; kedaluwarsa → mulai lagi dari sekarang.
-- p_days null + p_lifetime true → jadikan Selamanya.
-- =====================================================================
create or replace function public.admin_extend_project(
  p_admin_id   uuid,
  p_project_id uuid,
  p_days       int,
  p_lifetime   boolean,
  p_note       text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.projects%rowtype;
  v_now timestamptz := now();
  v_paid boolean;
begin
  perform public.assert_admin(p_admin_id);
  if not p_lifetime and (p_days is null or p_days < 1 or p_days > 3650) then
    raise exception 'days_invalid' using errcode = 'P0001';
  end if;

  select * into p from public.projects where id = p_project_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0001';
  end if;

  -- Projek yang belum pernah dibayar juga boleh diberi hari (mis. hadiah/kompensasi).
  v_paid := p.is_lifetime or p.pending_days > 0 or p.active_until is not null or p.publish_deadline is not null;

  if p_lifetime then
    p.is_lifetime := true;
    p.purge_after := null;
    p.publish_deadline := coalesce(p.publish_deadline, v_now + interval '30 days');
  elsif p.is_lifetime then
    raise exception 'already_lifetime' using errcode = 'P0001';
  elsif not v_paid or (p.first_published_at is null and p.active_until is null
                       and (p.publish_deadline is null or v_now <= p.publish_deadline)) then
    p.pending_days := p.pending_days + p_days;
    p.publish_deadline := coalesce(p.publish_deadline, v_now + interval '30 days');
  else
    if p.active_until is null then
      p.active_until := p.publish_deadline + make_interval(days => p.pending_days);
      p.pending_days := 0;
    end if;
    if p.active_until > v_now then
      p.active_until := p.active_until + make_interval(days => p_days);
    else
      p.active_until := v_now + make_interval(days => p_days);
    end if;
  end if;

  if not p.is_lifetime and p.active_until is not null then
    p.purge_after := p.active_until + interval '30 days';
  end if;

  update public.projects
     set is_lifetime = p.is_lifetime,
         pending_days = p.pending_days,
         publish_deadline = p.publish_deadline,
         active_until = p.active_until,
         purge_after = p.purge_after
   where id = p.id;

  insert into public.admin_audit_logs (admin_id, action, target_table, target_id, payload)
  values (p_admin_id, 'project.extend', 'projects', p_project_id::text,
          jsonb_build_object('days', p_days, 'lifetime', p_lifetime, 'note', p_note,
                             'active_until', p.active_until, 'pending_days', p.pending_days));
end;
$$;

revoke all on function public.admin_extend_project(uuid, uuid, int, boolean, text) from public, anon, authenticated;
grant execute on function public.admin_extend_project(uuid, uuid, int, boolean, text) to service_role;

-- =====================================================================
-- admin_stats — angka ringkasan untuk /admin (rentang [p_from, p_to)).
-- Hari dihitung dalam WIB.
-- =====================================================================
create or replace function public.admin_stats(p_from timestamptz, p_to timestamptz)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'revenue',      coalesce((select sum(gross_amount) from public.orders
                               where status = 'paid' and paid_at >= p_from and paid_at < p_to), 0),
    'paid_orders',  (select count(*) from public.orders where status = 'paid' and paid_at >= p_from and paid_at < p_to),
    'all_orders',   (select count(*) from public.orders where created_at >= p_from and created_at < p_to),
    'new_users',    (select count(*) from public.profiles where created_at >= p_from and created_at < p_to),
    'total_users',  (select count(*) from public.profiles),
    'active_links', (select count(*) from public.projects
                      where slug is not null and disabled_at is null
                        and (is_lifetime or active_until > now())),
    'expiring_7d',  (select count(*) from public.projects
                      where disabled_at is null and not is_lifetime
                        and active_until > now() and active_until <= now() + interval '7 days'),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day, 'revenue', d.revenue, 'orders', d.orders) order by d.day)
        from (
          select (paid_at at time zone 'Asia/Jakarta')::date as day,
                 sum(gross_amount) as revenue, count(*) as orders
            from public.orders
           where status = 'paid' and paid_at >= p_from and paid_at < p_to
           group by 1
        ) d), '[]'::jsonb),
    'top_templates', coalesce((
      select jsonb_agg(jsonb_build_object('template_id', t.template_id, 'orders', t.orders, 'revenue', t.revenue) order by t.revenue desc)
        from (
          select pr.template_id, count(*) as orders, sum(o.gross_amount) as revenue
            from public.orders o join public.projects pr on pr.id = o.project_id
           where o.status = 'paid' and o.paid_at >= p_from and o.paid_at < p_to
           group by pr.template_id
           order by revenue desc
           limit 5
        ) t), '[]'::jsonb)
  );
$$;

revoke all on function public.admin_stats(timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.admin_stats(timestamptz, timestamptz) to service_role;

-- Pencarian link per slug/judul di /admin/link.
create index if not exists projects_active_until_idx on public.projects (active_until) where slug is not null;
