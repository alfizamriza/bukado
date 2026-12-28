-- =====================================================================
-- Bukado — template undangan pernikahan "Benang Restu". Aman dijalankan ulang.
-- Komponen: src/templates/benang-restu/ (component_key = 'benang-restu').
-- Konfirmasi kehadiran dikirim tamu lewat WhatsApp, jadi tidak ada tabel baru.
-- =====================================================================

insert into public.templates
  (slug, component_key, category_id, name, tagline, description, price_per_day, lifetime_price, promo_percent, is_featured, sort_order)
values
  ('benang-restu', 'benang-restu', (select id from public.categories where slug = 'undangan'),
   'Benang Restu', 'Undangan pernikahan bermotif tenun, dibuka dengan menarik pita',
   'Undangan pernikahan bernuansa kain tenun: tamu menarik pita untuk membuka pintu kain, lalu seutas benang menjahit tiap bagian. Berisi mempelai, kalender bertanda dan hitung mundur, rangkaian acara dengan tombol simpan ke kalender, peta lokasi, pedoman busana, galeri, konfirmasi kehadiran lewat WhatsApp, dan tanda kasih. Tiga pilihan warna: gading-marun, zamrud, dan jambu.',
   2000, 249000, 0, true, 8)
on conflict (slug) do nothing;
