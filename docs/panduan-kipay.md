# Panduan QRIS KiPay

QRIS di halaman bayar diproses KiPay. E-wallet, transfer bank, dan kartu tetap lewat DOKU.
QRIS milik DOKU tidak ditawarkan.

| `KIPAY_IS_PRODUCTION` | Yang terjadi |
|---|---|
| `false` atau kosong | QRIS tidak terlihat pelanggan. Admin melihat panel uji Sandbox di halaman bayar pesanannya sendiri. |
| `true` | QRIS tampil paling atas untuk semua pelanggan, dengan uang sungguhan. Panel uji mati. |

Mode ini harus sama dengan **Mode** project di KiPay. Transaksi dari mode yang berbeda selalu ditolak,
karena transaksi Sandbox bisa dibuat lunas tanpa uang.

## Menyalakan Production

1. Di KiPay → **Project & Webhook**: **Mode** = Production, **Penanggung Fee Admin** = Ditanggung Merchant,
   **Webhook URL** = `https://<domain>/api/kipay/webhook`.
2. Di Vercel → Settings → Environment Variables (Production), isi:
   - `KIPAY_API_KEY`: API Key yang sekarang tampil di KiPay
   - `KIPAY_WEBHOOK_SECRET`: secret berawalan `whsec_` (wajib; tanpa ini QRIS tidak ditawarkan)
   - `KIPAY_IS_PRODUCTION`: `true`
3. **Redeploy**, lalu klik **Test Webhook** di KiPay. Hasil yang benar: 200.
4. Buat satu pesanan termurah dan bayar sungguhan. Pastikan pesanan lunas dan saldonya masuk di KiPay.
5. Coba cairkan saldo itu ke rekening sebelum mengandalkan KiPay untuk semua pelanggan.

Jangan kirim API Key atau secret lewat chat, dan jangan commit `.env.local`.

## Yang dilihat pelanggan

- Nominal QRIS = total pesanan, ditambah kode unik bila KiPay memberikannya, dan harus dibayar persis.
- Satu kode QRIS berlaku selama waktu dari KiPay (Production: 2 jam, Sandbox: 15 menit). Setelah habis, pelanggan membuat kode baru untuk pesanan yang sama.
- Halaman berubah lunas lewat webhook. Selama halaman terbuka, server juga menanyakan statusnya ke KiPay.

Pesanan lunas tercatat dengan jenis `KIPAY_QRIS` (Production) atau `KIPAY_SANDBOX` (uji). Laporan admin
memakai total pesanan, tanpa kode unik dan sebelum dipotong biaya KiPay.

## Bila bermasalah

| Jawaban webhook | Arti |
|---|---|
| 503 | `KIPAY_API_KEY` atau `KIPAY_WEBHOOK_SECRET` belum diisi, atau belum redeploy |
| 401 | Secret tidak cocok; buat ulang secret di KiPay lalu perbarui di Vercel |
| 500 | Gagal membaca KiPay atau database; KiPay akan mengirim ulang |
| 200 "Mode transaksi berbeda" | Mode project KiPay tidak sama dengan `KIPAY_IS_PRODUCTION` |

Untuk mematikan QRIS, ubah `KIPAY_IS_PRODUCTION` menjadi `false` lalu redeploy. Selesaikan dulu QRIS yang
sedang dibayar: transaksi Production yang masuk sesudahnya tidak diproses otomatis.

## Menguji dengan Sandbox

1. Pakai project KiPay bermode Sandbox dan `KIPAY_IS_PRODUCTION=false`.
2. Masuk sebagai admin, beli satu template, lalu buka halaman bayarnya.
3. Klik **Buat QRIS uji** → **Simulasikan bayar** → **Cek status**. Jangan scan QR-nya.
