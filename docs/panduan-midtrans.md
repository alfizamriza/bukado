# Panduan Midtrans Sandbox — Bukado

Pembayaran memakai **Midtrans Snap** (popup pembayaran: QRIS, GoPay/e-wallet, Virtual Account,
kartu). Di mode **Sandbox** tidak ada uang sungguhan.

> Kunci Midtrans hanya diisi di `.env.local` (lokal) dan di Environment Variables Vercel.
> Jangan pernah menempelkan kunci di chat, issue, atau commit.

## 1. Daftar & ambil kunci

1. Daftar/masuk di <https://dashboard.midtrans.com>, lalu pindah ke environment **Sandbox**
   (tombol pilihan environment di kiri atas), atau buka <https://dashboard.sandbox.midtrans.com>.
2. Buka **Settings → Access Keys**. Jika server key dibuat dengan pengaturan izin
   (*Generate Server Key*), set **Snap Checkout = Write**; izin lain boleh *None*.
   Tanpa izin ini, pembuatan transaksi ditolak `403 Access denied`.
3. Salin ke `.env.local`:

   ```env
   MIDTRANS_IS_PRODUCTION=false
   MIDTRANS_SERVER_KEY=...      # Server Key (RAHASIA, hanya server)
   NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=...   # Client Key (publik, dipakai popup Snap)
   ```

4. **Restart** `npm run dev` supaya variabel baru terbaca.

## 2. Jalankan migrasi database

Di Supabase → **SQL Editor**, jalankan isi `supabase/migrations/20261225000004_payments.sql`.
Migrasi ini membuat tabel paket, aturan custom, kode promo, projek, order, log webhook, dan
fungsi `apply_paid_order`, beserta data awal:

| Paket | Durasi | Diskon |
|---|---|---|
| 7 Hari | 7 hari | 0% |
| 30 Hari | 30 hari | 20% |
| 1 Tahun | 365 hari | 40% |
| Selamanya | — | harga Selamanya per template |

Kode promo contoh: `KADOPERTAMA` (10%, minimal belanja Rp 10.000, 1× per user).
Harga dan diskon nanti diatur dari dashboard admin (tahap 7).

## 3. Atur Notification URL (webhook)

Status **lunas hanya berasal dari webhook** Midtrans yang signature dan nominalnya sudah
diverifikasi server. Popup Snap di browser tidak pernah dianggap bukti bayar.

Midtrans perlu bisa menjangkau server kita lewat internet:

- **Produksi/Vercel**: Settings → **Configuration** → *Payment Notification URL*:
  `https://kadolink.vercel.app/api/midtrans/webhook`
- **Lokal**: `localhost` tidak bisa dijangkau Midtrans. Pakai tunnel, misalnya
  [ngrok](https://ngrok.com) (`ngrok http 3000`) atau Cloudflare Tunnel, lalu isi
  *Payment Notification URL* dengan `https://<alamat-tunnel>/api/midtrans/webhook`.
  Tanpa tunnel, popup tetap bisa dibayar, tetapi status di Bukado akan tetap
  "menunggu" karena webhook tidak sampai.

*Finish/Unfinish/Error Redirect URL* tidak wajib diisi: Bukado mengirim URL kembali
(`/bayar/<kode-order>`) di setiap transaksi.

## 4. Uji pembayaran Sandbox

1. Masuk ke Bukado → pilih template → **Gunakan** → pilih paket → centang
   "Saya mengerti" → **Bayar**.
2. Di popup Snap pilih metode, lalu selesaikan dengan simulator Sandbox:
   - **QRIS / GoPay**: buka <https://simulator.sandbox.midtrans.com> → menu QRIS/GoPay,
     tempel URL gambar QR dari popup, lalu bayar.
   - **Virtual Account** (mis. BCA/BNI/BRI): salin nomor VA, buka simulator → menu bank
     yang sama → masukkan nomor VA → bayar.
   - **Kartu kredit**: nomor `4811 1111 1111 1114`, CVV `123`, kedaluwarsa bulan/tahun
     apa pun di masa depan, OTP `112233`.
3. Halaman `/bayar/<kode-order>` otomatis berubah menjadi **Pembayaran lunas** setelah
   webhook diterima. Riwayatnya ada di **Dashboard → Riwayat pembayaran**.

## 5. Cara kerja keamanan (ringkas)

| Pemeriksaan | Di mana |
|---|---|
| Harga dihitung ulang di server (browser hanya mengirim pilihan paket & kode promo) | `src/lib/pricing.ts`, `src/app/(app)/beli/actions.ts` |
| Signature `SHA512(order_id + status_code + gross_amount + ServerKey)` dibandingkan waktu-konstan | `src/lib/midtrans-core.ts` |
| `gross_amount` webhook harus sama persis dengan order di DB | `src/lib/payments/webhook.ts` |
| Notifikasi dobel: log unik per (order, transaksi, status) + `apply_paid_order` hanya memproses order yang belum lunas (baris dikunci) | migrasi `0004`, fungsi `apply_paid_order` |
| `apply_paid_order` hanya bisa dipanggil `service_role` | migrasi `0004` |
| User tidak bisa insert/update order (RLS + grant) | migrasi `0004` |

## 6. Pindah ke Produksi (nanti)

1. Aktifkan akun Midtrans Production (verifikasi bisnis).
2. Ganti kunci dengan kunci Production dan set `MIDTRANS_IS_PRODUCTION=true` di Vercel.
3. Isi Payment Notification URL di dashboard **Production**.

## 7. Notifikasi ditolak "Signature tidak valid"

Dashboard Midtrans versi baru punya **Signature Secret Key** (Settings › Access Keys) yang
dipakai untuk menandatangani notifikasi, terpisah dari Server Key. Isi ke `.env.local`
(dan Environment Variables Vercel), lalu restart server:

```env
MIDTRANS_SIGNATURE_KEY=...
```

Bila kosong, server memakai `MIDTRANS_SERVER_KEY` (perilaku akun Midtrans lama).
