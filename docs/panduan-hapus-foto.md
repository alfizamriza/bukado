# Panduan hapus foto otomatis

Foto projek yang masa aktifnya habis dihapus permanen untuk menghemat penyimpanan.

| Projek | Foto disimpan setelah masa aktif habis |
|---|---|
| Dibeli setelah migrasi dijalankan | 7 hari |
| Dibeli sebelum migrasi | 30 hari, sampai diperpanjang dengan pesanan baru |
| Selamanya, atau dinonaktifkan admin | tidak dihapus |

- **Dihapus:** foto projek, foto photobooth, gambar tanda tangan penerima.
- **Tetap ada:** projek, teks di draf, link, QR, pesanan, dan harapan tertulis penerima.
- Projek dengan pesanan perpanjangan yang masih menunggu pembayaran dilewati.
- Setelah diperpanjang, pemilik mengunggah foto lagi lalu Publish. Sebelum itu link menampilkan "Segera hadir".
- Bila SMTP terisi, pemilik mendapat email dan foto baru dihapus paling cepat 3 hari sesudahnya.
  Bila email gagal terkirim, penghapusan projek itu ditunda.

## Mengaktifkan

1. Deploy kodenya, lalu jalankan `supabase/migrations/20261231000014_hapus_foto_otomatis.sql`
   di Supabase → SQL Editor. File ini tidak menghapus foto.
2. Di Vercel → Settings → Environment Variables, isi `CRON_SECRET` dengan teks acak
   minimal 16 karakter, lalu redeploy. **Jangan dibagikan atau di-commit.**
3. Buka **Admin → Hapus foto** dan periksa daftarnya. Selama `PHOTO_PURGE_ENABLED`
   bukan `true`, tidak ada foto yang dihapus dan tidak ada email yang dikirim.
4. Setelah daftarnya benar, isi `PHOTO_PURGE_ENABLED=true` lalu redeploy.

Tugas berjalan sekitar pukul 02.00 WIB (`vercel.json`). Tiap penghapusan tercatat di
**Admin → Log** sebagai `project.purge_media`. Untuk berhenti, kembalikan
`PHOTO_PURGE_ENABLED=false` lalu redeploy; foto yang sudah dihapus tidak bisa dikembalikan.

Mengubah lama simpan: ubah default `retention_days` di database (tabel `projects` dan
`orders`) lewat migrasi baru, dan `MEDIA_RETENTION_DAYS` di `src/lib/projects/retention.ts`.
