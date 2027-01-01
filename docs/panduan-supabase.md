# Panduan: membuat projek Supabase untuk Bukado

Waktu: ±15 menit. Semua langkah di browser, gratis (paket Free cukup untuk mulai).

## 1. Buat akun & projek

1. Buka <https://supabase.com> → **Start your project** → daftar (bisa pakai akun GitHub/Google).
2. Klik **New project**.
   - **Name**: `bukado`
   - **Database Password**: klik *Generate a password*, lalu **simpan di pengelola kata sandi**.
     (Tidak dibutuhkan aplikasi, tapi perlu bila nanti memakai Supabase CLI.)
   - **Region**: `Southeast Asia (Singapore)` — paling dekat ke Indonesia.
3. Klik **Create new project**, tunggu ±2 menit sampai statusnya siap.

## 2. Isi `.env.local`

1. Di folder projek, salin `.env.example` menjadi `.env.local`.
2. Di Supabase buka **Project Settings → API Keys** (dan **Data API** untuk URL):
   | Isi di `.env.local` | Ambil dari |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL, mis. `https://abcd1234.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (`sb_publishable_…`) |
   | `SUPABASE_SECRET_KEY` | Secret key (`sb_secret_…`) — klik *Reveal* |
3. `NEXT_PUBLIC_SITE_URL=http://localhost:3000` untuk lokal.

> **Penting:** secret key melewati semua aturan keamanan database. Jangan dikirim ke siapa pun,
> jangan ditempel di chat, jangan di-commit. Kalau bocor: *API Keys → Secret keys → Revoke*, lalu buat baru.

## 3. Jalankan migrasi database

1. Buka **SQL Editor → New query**.
2. Buka file `supabase/migrations/20261225000001_profiles_roles.sql`, salin **seluruh** isinya, tempel, klik **Run**.
3. Harus muncul `Success. No rows returned`.
4. Cek di **Table Editor**: tabel `profiles` ada, dan ikon gembok bertuliskan *RLS enabled*.

Setiap tahap berikutnya menambah file migrasi baru; jalankan berurutan sesuai nama file.

## 4. Atur URL autentikasi

**Authentication → URL Configuration**:
- **Site URL**: `http://localhost:3000` (ganti ke URL Vercel saat deploy).
- **Redirect URLs** → *Add URL*, tambahkan:
  - `http://localhost:3000/**`
  - `https://*-<nama-akun-vercel>.vercel.app/**` (preview Vercel, isi nanti)
  - `https://<nama-projek>.vercel.app/**` (produksi, isi nanti)

## 5. Ubah template email (agar link email tetap jalan di perangkat lain)

**Authentication → Emails → Templates**:

Buka tiap template, isi **Subject**, lalu ganti seluruh isi **Body** (mode *Source*) dengan file ini:

| Template | Subject | Isi |
|---|---|---|
| Confirm signup | `Satu langkah lagi: aktifkan akun Bukado` | `supabase/templates/konfirmasi-akun.html` |
| Reset password | `Atur ulang kata sandi Bukado` | `supabase/templates/reset-sandi.html` |

Jangan ubah bagian `{{ .SiteURL }}` dan `{{ .TokenHash }}`: Supabase mengisinya saat mengirim.
Gambar dimuat dari `https://bukado-beta.vercel.app`; ganti alamat itu bila domain berubah.

> Pengiriman email bawaan Supabase dibatasi (beberapa email per jam) dan hanya untuk uji coba.
> Untuk produksi, atur SMTP sendiri di **Authentication → Emails → SMTP Settings**
> (mis. Resend/Brevo). Dibahas di panduan deploy (tahap 8).

## 6. Aktifkan login Google

Ikuti `docs/panduan-google-oauth.md`.

## 7. Jalankan aplikasi & jadikan akunmu admin

```powershell
npm install
npm run dev
```

1. Buka <http://localhost:3000/daftar>, buat akun, konfirmasi lewat email.
2. Di Supabase **SQL Editor**, jalankan (ganti email):
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'email-kamu@contoh.com');
   ```
3. Muat ulang situs → tombol **Admin** muncul di header, dan `/admin` bisa dibuka.
   Akun lain yang membuka `/admin` akan mendapat halaman 404.
