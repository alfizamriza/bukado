-- =====================================================================
-- Bukado — perbaikan hak akses service_role
-- Projek Supabase baru tidak otomatis memberi hak tabel di schema public
-- ke service_role (secret key). Kode server tepercaya (webhook Midtrans,
-- aksi admin) memakai secret key, jadi hak diberikan eksplisit di sini.
-- service_role memang melewati RLS; anon/authenticated tetap dibatasi RLS
-- dan grant kolom di migrasi 0001.
-- =====================================================================

grant usage on schema public to service_role;
grant all on table public.profiles to service_role;
grant execute on function public.is_admin() to service_role;

-- Tabel/fungsi/sequence yang dibuat migrasi berikutnya otomatis ikut.
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
