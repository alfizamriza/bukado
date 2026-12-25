-- =====================================================================
-- Bukado — template gratis + template "Kolam Tenang"
-- Jalankan di Supabase SQL Editor setelah migrasi 0007. Aman dijalankan ulang.
-- =====================================================================

-- ---------- Template gratis ----------
-- is_free  : template bisa dipakai tanpa bayar.
-- free_days: masa aktif projek gratis (mulai saat publish pertama, sama seperti
--            paket berbayar); null = Selamanya.
alter table public.templates add column if not exists is_free boolean not null default false;
alter table public.templates add column if not exists free_days int;
alter table public.templates drop constraint if exists templates_free_days_check;
alter table public.templates add constraint templates_free_days_check check (free_days is null or free_days between 1 and 3650);

-- Penanda projek yang dibuat dari klaim gratis. Satu user hanya bisa
-- mengklaim satu projek gratis per template (perpanjangan tetap lewat bayar).
alter table public.projects add column if not exists is_free_claim boolean not null default false;
create unique index if not exists projects_free_claim_once on public.projects (user_id, template_id) where is_free_claim;

-- =====================================================================
-- claim_free_template — buat projek gratis untuk user. Idempoten: bila user
-- sudah pernah mengklaim template ini, id projek lama dikembalikan.
-- Dipanggil server (secret key) setelah login dicek; TIDAK bisa dipanggil user.
-- =====================================================================
create or replace function public.claim_free_template(
  p_user_id     uuid,
  p_template_id uuid,
  p_title       text,
  p_draft       jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.templates%rowtype;
  v_id uuid;
begin
  select * into t from public.templates where id = p_template_id;
  if not found or not t.is_visible or not t.is_free then
    raise exception 'not_free' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.categories where id = t.category_id and is_active) then
    raise exception 'not_free' using errcode = 'P0001';
  end if;

  select id into v_id from public.projects
   where user_id = p_user_id and template_id = p_template_id and is_free_claim;
  if found then
    return v_id;
  end if;

  begin
    insert into public.projects (user_id, template_id, title, draft_data, is_free_claim,
                                 pending_days, is_lifetime, publish_deadline)
    values (p_user_id, p_template_id, left(coalesce(nullif(btrim(p_title), ''), t.name), 80), coalesce(p_draft, '{}'::jsonb), true,
            coalesce(t.free_days, 0), t.free_days is null, now() + interval '30 days')
    returning id into v_id;
  exception when unique_violation then
    -- Klik ganda bersamaan: kembalikan projek yang baru dibuat permintaan lain.
    select id into v_id from public.projects
     where user_id = p_user_id and template_id = p_template_id and is_free_claim;
  end;
  return v_id;
end;
$$;

revoke all on function public.claim_free_template(uuid, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.claim_free_template(uuid, uuid, text, jsonb) to service_role;

-- ---------- Template baru: Kolam Tenang ----------
insert into public.templates
  (slug, component_key, category_id, name, tagline, description, price_per_day, lifetime_price, promo_percent, is_featured, sort_order)
values
  ('kolam-tenang', 'kolam-tenang', (select id from public.categories where slug = 'hadiah'),
   'Kolam Tenang', 'Kolam koi interaktif berisi kenangan untuk pasangan',
   'Pembuka penuh kucing & bunga, ledakan bunga menuju kolam beriak dengan ikan koi yang bisa diberi makan. Surat efek ketik, galeri polaroid, buket alasan sayang, kotak musik, peta kenangan, pertanyaan cinta, dan hitung mundur.',
   1500, 179000, 0, true, 4)
on conflict (slug) do nothing;
