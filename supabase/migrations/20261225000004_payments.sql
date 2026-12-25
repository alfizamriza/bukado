-- =====================================================================
-- Bukado — Tahap 4: paket, kode promo, projek, order, log webhook Midtrans
-- Jalankan di Supabase SQL Editor setelah migrasi 0001–0003.
--
-- Prinsip keamanan:
--   * Order dibuat oleh server (secret key), user tidak bisa insert/update order.
--   * Status lunas HANYA lewat apply_paid_order(), yang hanya boleh dipanggil
--     service_role (dipanggil webhook setelah signature & nominal diverifikasi).
--   * apply_paid_order() mengunci baris order dan hanya memproses order yang
--     belum lunas → webhook dobel tidak menambah hari dua kali (idempoten).
-- =====================================================================

-- ---------- Enum ----------
do $$ begin
  create type public.order_status as enum ('pending', 'paid', 'failed', 'expired', 'cancelled', 'refunded');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.order_kind as enum ('new', 'extend');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.promo_type as enum ('percent', 'fixed');
exception when duplicate_object then null; end $$;

-- ---------- Paket durasi ----------
create table if not exists public.packages (
  id               uuid primary key default gen_random_uuid(),
  code             text not null unique check (code ~ '^[a-z0-9]+$' and char_length(code) <= 20),
  name             text not null check (char_length(name) between 2 and 40),
  duration_days    int  check (duration_days is null or duration_days > 0),
  is_lifetime      boolean not null default false,
  discount_percent int  not null default 0 check (discount_percent between 0 and 90),
  is_active        boolean not null default true,
  sort_order       int  not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  -- paket Selamanya tidak punya durasi; paket biasa wajib punya durasi
  check ((is_lifetime and duration_days is null) or (not is_lifetime and duration_days is not null))
);

drop trigger if exists packages_set_updated_at on public.packages;
create trigger packages_set_updated_at before update on public.packages
  for each row execute function public.set_updated_at();

-- ---------- Aturan durasi custom (satu baris) ----------
create table if not exists public.custom_duration_rules (
  id               boolean primary key default true check (id),
  is_active        boolean not null default true,
  min_days         int not null default 1 check (min_days >= 1),
  max_days         int check (max_days is null or max_days >= min_days), -- null = tanpa batas atas
  discount_percent int not null default 0 check (discount_percent between 0 and 90),
  updated_at       timestamptz not null default now()
);

drop trigger if exists custom_duration_rules_set_updated_at on public.custom_duration_rules;
create trigger custom_duration_rules_set_updated_at before update on public.custom_duration_rules
  for each row execute function public.set_updated_at();

-- ---------- Kode promo ----------
create table if not exists public.promo_codes (
  id                uuid primary key default gen_random_uuid(),
  -- disimpan HURUF BESAR; pencarian di server memakai upper() → tidak peka huruf besar/kecil
  code              text not null unique check (code ~ '^[A-Z0-9_-]{3,30}$'),
  type              public.promo_type not null,
  value             int  not null check (value > 0),
  min_amount        int  not null default 0 check (min_amount >= 0),
  max_uses          int  check (max_uses is null or max_uses > 0),
  max_uses_per_user int  not null default 1 check (max_uses_per_user > 0),
  used_count        int  not null default 0 check (used_count >= 0),
  valid_from        timestamptz,
  valid_until       timestamptz,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (type <> 'percent' or value <= 100)
);

drop trigger if exists promo_codes_set_updated_at on public.promo_codes;
create trigger promo_codes_set_updated_at before update on public.promo_codes
  for each row execute function public.set_updated_at();

-- ---------- Projek ----------
create table if not exists public.projects (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references public.profiles (id) on delete cascade,
  template_id        uuid not null references public.templates (id) on delete restrict,
  title              text not null check (char_length(title) between 1 and 80),
  slug               text unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 40),
  draft_slug         text unique check (draft_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(draft_slug) between 3 and 40),
  draft_data         jsonb not null default '{}'::jsonb,
  published_data     jsonb,
  qr_config          jsonb not null default '{}'::jsonb,
  pending_days       int  not null default 0 check (pending_days >= 0),
  publish_deadline   timestamptz,
  first_published_at timestamptz,
  last_published_at  timestamptz,
  active_until       timestamptz,
  is_lifetime        boolean not null default false,
  purge_after        timestamptz,
  disabled_at        timestamptz,
  disabled_reason    text check (char_length(disabled_reason) <= 300),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists projects_user_idx on public.projects (user_id, created_at desc);

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

-- ---------- Order ----------
create table if not exists public.orders (
  id                      uuid primary key default gen_random_uuid(),
  order_code              text not null unique check (order_code ~ '^BKD-[0-9]{8}-[A-Z0-9]{6,10}$'),
  user_id                 uuid not null references public.profiles (id) on delete restrict,
  project_id              uuid not null references public.projects (id) on delete restrict,
  kind                    public.order_kind not null,
  package_id              uuid references public.packages (id) on delete set null,
  package_name            text not null,              -- snapshot, mis. "30 Hari" / "Custom 12 hari"
  is_lifetime             boolean not null default false,
  days                    int  check (days is null or days > 0), -- null untuk Selamanya
  price_per_day           int  not null check (price_per_day >= 0),
  subtotal                int  not null check (subtotal >= 0),
  package_discount        int  not null default 0 check (package_discount >= 0),
  promo_discount          int  not null default 0 check (promo_discount >= 0),
  promo_code_id           uuid references public.promo_codes (id) on delete set null,
  gross_amount            int  not null check (gross_amount >= 1000),
  status                  public.order_status not null default 'pending',
  snap_token              text,
  snap_redirect_url       text,
  midtrans_transaction_id text,
  payment_type            text,
  paid_at                 timestamptz,
  expires_at              timestamptz not null,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  check ((is_lifetime and days is null) or (not is_lifetime and days is not null)),
  check (gross_amount = subtotal - package_discount - promo_discount)
);

create index if not exists orders_user_idx on public.orders (user_id, created_at desc);
create index if not exists orders_project_idx on public.orders (project_id);
create index if not exists orders_status_idx on public.orders (status, created_at desc);

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

-- ---------- Log webhook Midtrans (audit & idempotensi) ----------
create table if not exists public.payment_notifications (
  id                 bigserial primary key,
  order_code         text not null,
  transaction_id     text not null,
  transaction_status text not null,
  fraud_status       text,
  status_code        text not null,
  gross_amount       text not null,       -- persis seperti dikirim Midtrans
  signature_valid    boolean not null,
  amount_valid       boolean not null,
  raw                jsonb not null,
  processed_at       timestamptz,
  received_at        timestamptz not null default now(),
  unique (order_code, transaction_id, transaction_status)
);

create index if not exists payment_notifications_order_idx on public.payment_notifications (order_code);

-- ---------- Pemakaian promo (dibuat saat order lunas) ----------
create table if not exists public.promo_redemptions (
  id            uuid primary key default gen_random_uuid(),
  promo_code_id uuid not null references public.promo_codes (id) on delete cascade,
  user_id       uuid not null references public.profiles (id) on delete cascade,
  order_id      uuid not null unique references public.orders (id) on delete cascade,
  created_at    timestamptz not null default now()
);

create index if not exists promo_redemptions_user_idx on public.promo_redemptions (promo_code_id, user_id);

-- =====================================================================
-- apply_paid_order — SATU-SATUNYA jalur menandai order lunas.
-- Mengembalikan true bila order baru saja dilunasi, false bila sudah lunas
-- sebelumnya (notifikasi dobel) → pemanggil tetap membalas 200 ke Midtrans.
-- =====================================================================
create or replace function public.apply_paid_order(
  p_order_code     text,
  p_transaction_id text,
  p_payment_type   text,
  p_paid_at        timestamptz default now()
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders%rowtype;
  p public.projects%rowtype;
  v_now timestamptz := now();
begin
  -- Kunci baris order. Order yang sudah lunas/refund tidak diproses lagi.
  update public.orders
     set status = 'paid',
         paid_at = p_paid_at,
         midtrans_transaction_id = p_transaction_id,
         payment_type = p_payment_type
   where order_code = p_order_code
     and status not in ('paid', 'refunded')
  returning * into o;

  if not found then
    if exists (select 1 from public.orders where order_code = p_order_code) then
      return false; -- sudah lunas: idempoten
    end if;
    raise exception 'Order % tidak ditemukan', p_order_code using errcode = 'no_data_found';
  end if;

  select * into p from public.projects where id = o.project_id for update;

  if o.is_lifetime then
    p.is_lifetime := true;
    p.purge_after := null;
    p.publish_deadline := coalesce(p.publish_deadline, p_paid_at + interval '30 days');
  elsif o.kind = 'new' or (p.first_published_at is null and p.active_until is null
                            and (p.publish_deadline is null or v_now <= p.publish_deadline)) then
    -- Belum pernah berjalan: hari disimpan, mulai saat publish pertama.
    p.pending_days := p.pending_days + o.days;
    p.publish_deadline := coalesce(p.publish_deadline, p_paid_at + interval '30 days');
  else
    -- Sudah berjalan (publish, atau mulai otomatis karena lewat publish_deadline).
    if p.active_until is null then
      p.active_until := p.publish_deadline + make_interval(days => p.pending_days);
      p.pending_days := 0;
    end if;
    if p.active_until > v_now then
      p.active_until := p.active_until + make_interval(days => o.days);  -- masih aktif: ditambah
    else
      p.active_until := v_now + make_interval(days => o.days);           -- kedaluwarsa: mulai lagi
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

  if o.promo_code_id is not null then
    insert into public.promo_redemptions (promo_code_id, user_id, order_id)
    values (o.promo_code_id, o.user_id, o.id)
    on conflict (order_id) do nothing;
    update public.promo_codes set used_count = used_count + 1 where id = o.promo_code_id;
  end if;

  return true;
end;
$$;

revoke all on function public.apply_paid_order(text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.apply_paid_order(text, text, text, timestamptz) to service_role;

-- ---------- Hak akses tabel ----------
revoke all on table public.packages, public.custom_duration_rules, public.promo_codes, public.projects,
  public.orders, public.payment_notifications, public.promo_redemptions from anon, authenticated;

grant select on table public.packages, public.custom_duration_rules to anon, authenticated;
grant insert, update, delete on table public.packages, public.custom_duration_rules to authenticated; -- RLS: admin
grant select, insert, update, delete on table public.promo_codes to authenticated;                  -- RLS: admin
grant select on table public.projects to authenticated;
-- User hanya boleh mengubah kolom ini (slug, masa aktif, dll. lewat server).
grant update (title, draft_data, qr_config) on table public.projects to authenticated;
grant select on table public.orders, public.payment_notifications, public.promo_redemptions to authenticated;

grant all on table public.packages, public.custom_duration_rules, public.promo_codes, public.projects,
  public.orders, public.payment_notifications, public.promo_redemptions to service_role;
grant usage, select on sequence public.payment_notifications_id_seq to service_role;

-- ---------- RLS ----------
alter table public.packages              enable row level security;
alter table public.custom_duration_rules enable row level security;
alter table public.promo_codes           enable row level security;
alter table public.projects              enable row level security;
alter table public.orders                enable row level security;
alter table public.payment_notifications enable row level security;
alter table public.promo_redemptions     enable row level security;

drop policy if exists "packages: publik baca yang aktif" on public.packages;
create policy "packages: publik baca yang aktif" on public.packages for select
  to anon, authenticated using (is_active or (select public.is_admin()));
drop policy if exists "packages: admin kelola" on public.packages;
create policy "packages: admin kelola" on public.packages for all
  to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "custom rules: publik baca" on public.custom_duration_rules;
create policy "custom rules: publik baca" on public.custom_duration_rules for select
  to anon, authenticated using (true);
drop policy if exists "custom rules: admin kelola" on public.custom_duration_rules;
create policy "custom rules: admin kelola" on public.custom_duration_rules for all
  to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Kode promo tidak bisa dibaca user (dicek oleh server agar kode tidak bisa didaftar).
drop policy if exists "promo: admin kelola" on public.promo_codes;
create policy "promo: admin kelola" on public.promo_codes for all
  to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "projects: pemilik baca" on public.projects;
create policy "projects: pemilik baca" on public.projects for select
  to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "projects: pemilik ubah isi" on public.projects;
create policy "projects: pemilik ubah isi" on public.projects for update
  to authenticated
  using (user_id = (select auth.uid()) and disabled_at is null)
  with check (user_id = (select auth.uid()) and disabled_at is null);

drop policy if exists "orders: pemilik baca" on public.orders;
create policy "orders: pemilik baca" on public.orders for select
  to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "notifikasi: admin baca" on public.payment_notifications;
create policy "notifikasi: admin baca" on public.payment_notifications for select
  to authenticated using ((select public.is_admin()));

drop policy if exists "redemptions: pemilik baca" on public.promo_redemptions;
create policy "redemptions: pemilik baca" on public.promo_redemptions for select
  to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

-- ---------- Data awal ----------
insert into public.packages (code, name, duration_days, is_lifetime, discount_percent, sort_order) values
  ('7d',       '7 Hari',    7,    false, 0,  1),
  ('30d',      '30 Hari',   30,   false, 20, 2),
  ('1y',       '1 Tahun',   365,  false, 40, 3),
  ('lifetime', 'Selamanya', null, true,  0,  4)
on conflict (code) do nothing;

insert into public.custom_duration_rules (id, min_days, max_days, discount_percent)
values (true, 1, null, 0)
on conflict (id) do nothing;

-- Kode promo contoh untuk uji Sandbox (boleh dihapus dari dashboard admin nanti).
insert into public.promo_codes (code, type, value, min_amount, max_uses, max_uses_per_user)
values ('KADOPERTAMA', 'percent', 10, 10000, null, 1)
on conflict (code) do nothing;
