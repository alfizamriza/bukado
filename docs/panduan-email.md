# Panduan email pengingat pembayaran

Admin → Transaksi punya tombol **Ingatkan** untuk pesanan yang masih menunggu
pembayaran. Tombol itu mengirim email berisi rincian pesanan dan tautan ke
`/bayar/<kode-order>`. Pelanggan yang belum login diminta masuk dulu.

- Status dicek ke DOKU sebelum mengirim, jadi pesanan yang baru lunas tidak ditagih.
- Pesanan yang sama hanya bisa diingatkan lagi setelah 3 jam.
- Setiap pengiriman tercatat di **Admin → Log** sebagai `order.remind`.

## Mengisi SMTP dengan Gmail (tanpa domain sendiri)

1. Aktifkan **Verifikasi 2 Langkah** di akun Google pengirim.
2. Buat **App Password** di <https://myaccount.google.com/apppasswords>.
3. Isi `.env.local`:

   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_USER=alamat-kamu@gmail.com
   SMTP_PASS=app password 16 huruf tanpa spasi
   ```

4. Isi variabel yang sama di Vercel (Project → Settings → Environment Variables),
   lalu redeploy. **`SMTP_PASS` jangan pernah dibagikan atau di-commit.**

Penyedia lain (Brevo, Resend, SMTP hosting) memakai variabel yang sama. Bila sudah
punya domain sendiri, isi `EMAIL_FROM` dengan alamat di domain itu setelah
diverifikasi di penyedia tersebut.
