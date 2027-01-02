-- Template "Misi Si Jaring". Aman dijalankan berulang.
-- Tanda tangan undangan memakai tabel janji_responses dan bucket janji-signatures
-- yang sudah ada, jadi yang ditambahkan hanya satu baris katalog.
-- Harga bisa diubah di Admin → Template.
insert into public.templates
  (slug, component_key, category_id, name, tagline, description, price_per_day, lifetime_price, promo_percent, is_featured, sort_order)
values
  ('misi-si-jaring', 'misi-si-jaring', (select id from public.categories where slug = 'hadiah'),
   'Misi Si Jaring', 'Permainan ulang tahun 3D bergaya komik, lengkap dengan undangan makan malam',
   'Kado ulang tahun yang dimainkan. Penerima turun dari atas kota komik, mencari benda pilihanmu di kotak perkakas, menjawab kuis iseng, dan meniup lilin di atap gedung. Setelah itu ia menyusuri lorong waktu berisi foto kalian sampai menemukan ucapanmu. Di akhir, kamu bisa menyelipkan undangan makan malam yang ditandatangani kalau ia setuju.',
   3000, 149000, 0, true, 10)
on conflict (slug) do nothing;
