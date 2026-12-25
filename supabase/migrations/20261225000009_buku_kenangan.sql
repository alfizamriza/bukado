-- =====================================================================
-- Bukado — template "Buku Kenangan" (game rasi bintang, adegan kapur,
-- buku kenangan 3D, peta kenangan). Aman dijalankan ulang.
-- =====================================================================
insert into public.templates
  (slug, component_key, category_id, name, tagline, description, price_per_day, lifetime_price, promo_percent, is_featured, sort_order)
values
  ('buku-kenangan', 'buku-kenangan', (select id from public.categories where slug = 'hadiah'),
   'Buku Kenangan', 'Rasi bintang, cerita bercahaya, dan buku foto 3D',
   'Penerima menyambungkan bintang sampai membentuk kalimat rahasia, menonton adegan bergaya kapur bercahaya, lalu membuka buku kenangan 3D yang halamannya bisa dibalik. Dilengkapi peta kenangan dan musik.',
   2000, 199000, 0, true, 5)
on conflict (slug) do nothing;
