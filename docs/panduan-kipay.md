# Panduan QRIS KiPay (khusus Sandbox)

Integrasi ini hanya untuk **menguji** KiPay. Pelanggan tetap membayar lewat DOKU.

- Panel **Uji QRIS KiPay (Sandbox)** hanya terlihat oleh admin, di halaman bayar pesanannya sendiri.
- Transaksi Sandbox bisa dibuat lunas tanpa uang, jadi server menolaknya untuk pesanan non-admin.
- Transaksi Production selalu ditolak. Menerima uang sungguhan perlu perubahan kode tersendiri.
- Pesanan uji yang lunas ikut terhitung di laporan admin, dengan jenis pembayaran `KIPAY_SANDBOX`.

## Memasang

1. Di KiPay → **Project & Webhook**, pastikan **Mode** = Sandbox dan **Penanggung Fee Admin** = Ditanggung Merchant.
2. Salin **API Key**, lalu isi `KIPAY_API_KEY` di `.env.local` (lokal) atau Vercel → Settings → Environment Variables. Di Vercel, redeploy.
3. Setelah versi ini tayang, isi **Webhook URL** di KiPay dengan `https://<domain>/api/kipay/webhook`, lalu **Simpan Webhook**.
4. Secret berawalan `whsec_` hanya ditampilkan **sekali**. Salin ke `KIPAY_WEBHOOK_SECRET` di Vercel, lalu redeploy.
5. Klik **Test Webhook** di KiPay. Hasil yang benar: 200.

Jangan kirim API Key atau secret lewat chat, dan jangan commit `.env.local`.

## Menguji

1. Masuk sebagai admin, beli satu template, lalu buka halaman bayarnya.
2. Di panel KiPay, klik **Buat QRIS uji**, lalu **Simulasikan bayar**. Jangan scan QR-nya.
3. Halaman berubah lunas lewat webhook. Di komputer lokal webhook tidak bisa masuk, jadi klik **Cek status**.

| Jawaban webhook | Arti |
|---|---|
| 503 | `KIPAY_API_KEY` atau `KIPAY_WEBHOOK_SECRET` belum diisi, atau belum redeploy |
| 401 | Secret tidak cocok; buat ulang secret di KiPay lalu perbarui di Vercel |
| 500 | Gagal membaca KiPay atau database; KiPay akan mengirim ulang |

Untuk mematikan fitur, hapus `KIPAY_API_KEY` lalu redeploy.
