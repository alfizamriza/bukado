# Panduan DOKU Checkout (Sandbox → Produksi)

Bukado memakai **DOKU Checkout**. Di `/bayar/<kode-order>` pelanggan memilih jenis
metode (QRIS, e-wallet, transfer bank, atau kartu & lainnya), lalu form DOKU tampil di
halaman yang sama dan hanya berisi metode dari jenis itu. Jenis yang belum aktif di akun
DOKU ditandai "Belum tersedia" dan terbuka sendiri untuk pesanan baru setelah aktif. Tautan "Buka di halaman DOKU" di bawah form adalah cadangan
bila form tidak muncul.

## 1. Ambil kunci Sandbox

1. Masuk ke DOKU Back Office **Sandbox**: <https://sandbox.doku.com/bo>.
2. Buka **Integration → API Keys** (nama menu bisa sedikit berbeda).
3. Salin **Client ID** dan **Secret Key** ke `.env.local`:

   ```
   DOKU_IS_PRODUCTION=false
   DOKU_CLIENT_ID=...
   DOKU_SECRET_KEY=...
   ```

4. Isi variabel yang sama di Vercel (Project → Settings → Environment Variables),
   lalu redeploy. **Secret Key jangan pernah dibagikan atau di-commit.**

## 2. Atur Notification URL

Status **lunas hanya berasal dari notifikasi HTTP DOKU** yang signature HMAC-SHA256
dan nominalnya sudah diverifikasi server. Redirect browser setelah bayar tidak
pernah dianggap bukti bayar. Notifikasi ganda tidak diproses dua kali.

Di Back Office, isi Notification URL untuk setiap jenis pembayaran yang aktif
(VA, e-wallet, QRIS, kartu, gerai):

```
https://bukado-beta.vercel.app/api/doku/webhook
```

- Wajib bisa dijangkau dari internet publik dan sebaiknya `https://`.
- `localhost` tidak bisa dijangkau DOKU. Uji notifikasi di deployment Vercel.
- Path harus persis `/api/doku/webhook` karena path ini ikut ditandatangani.

Sebagai cadangan bila notifikasi terlambat, halaman bayar menanyakan status ke
DOKU **Check Status API** (request bertanda tangan dari server).

## 3. Uji pembayaran Sandbox

1. Beli template di Bukado, lalu pilih jenis metode di halaman bayar.
2. Selesaikan di form DOKU yang muncul, lalu bayar memakai simulator:
   <https://sandbox.doku.com/integration/simulator/>.
3. Tetap di halaman bayar: status berubah menjadi **lunas** setelah notifikasi masuk.
4. Cek log di **Admin → Transaksi** dan Back Office → Integration → HTTP Notification
   (bisa kirim ulang notifikasi dari sana).

## 4. Pindah ke produksi

1. Ambil Client ID & Secret Key **produksi** dari Back Office produksi.
2. Ganti di Vercel: `DOKU_IS_PRODUCTION=true`, `DOKU_CLIENT_ID`, `DOKU_SECRET_KEY`.
3. Isi Notification URL di Back Office produksi, lalu redeploy.
