# Panduan: login Google untuk Bukado

Waktu: ±15 menit. Butuh akun Google dan projek Supabase yang sudah dibuat
(`docs/panduan-supabase.md`).

## 1. Salin Callback URL dari Supabase

1. Supabase → **Authentication → Sign In / Providers → Google**.
2. Salin **Callback URL (for OAuth)**, bentuknya:
   `https://<project-ref>.supabase.co/auth/v1/callback`
   Biarkan tab ini terbuka.

## 2. Buat projek Google Cloud

1. Buka <https://console.cloud.google.com> dan masuk dengan akun Google.
2. Pilih projek di bagian atas → **New Project** → nama `Bukado` → **Create** → pilih projek itu.

## 3. Atur layar persetujuan (Google Auth Platform)

1. Menu **Google Auth Platform → Branding** (di beberapa akun bernama *OAuth consent screen*). Klik **Get started**.
2. Isi:
   - **App name**: `Bukado`
   - **User support email**: email kamu
   - **Audience**: **External**
   - **Contact information**: email kamu
3. Setujui kebijakan → **Create**.
4. **Branding** → (opsional) unggah logo `public/brand/logo.svg` yang sudah dikonversi ke PNG 120×120,
   isi **Authorized domains**: `supabase.co` (dan `vercel.app` / domain sendiri nanti).
5. **Data Access → Add or remove scopes**: centang `.../auth/userinfo.email`, `.../auth/userinfo.profile`, `openid` → **Update** → **Save**.
6. **Audience**: selama status *Testing*, hanya akun di **Test users** yang bisa login.
   Tambahkan email kamu sebagai test user. Saat siap rilis, klik **Publish app**.
   (Scope email/profil tidak butuh verifikasi Google.)

## 4. Buat OAuth Client ID

1. **Google Auth Platform → Clients → Create client**.
2. **Application type**: *Web application*. **Name**: `Bukado Web`.
3. **Authorized JavaScript origins**:
   - `http://localhost:3000`
   - `https://<nama-projek>.vercel.app` (tambahkan saat deploy)
4. **Authorized redirect URIs**: tempel **Callback URL Supabase** dari langkah 1
   (`https://<project-ref>.supabase.co/auth/v1/callback`).
5. **Create** → muncul **Client ID** dan **Client secret**. Salin keduanya.

> Client secret itu rahasia. Simpan hanya di Supabase (langkah 5), jangan di kode atau `.env.local`.

## 5. Tempel ke Supabase

Kembali ke tab Supabase → provider **Google**:
- Aktifkan **Enable Sign in with Google**.
- **Client IDs**: tempel Client ID.
- **Client Secret (for OAuth)**: tempel Client secret.
- **Save**.

## 6. Coba

1. `npm run dev` → buka <http://localhost:3000/masuk> → **Lanjut dengan Google**.
2. Pilih akun (yang terdaftar sebagai test user) → kembali ke `/dashboard`.
3. Di Supabase **Authentication → Users**, akun baru muncul dengan provider *google*,
   dan tabel `profiles` terisi nama + foto dari Google.

## Masalah umum

| Gejala | Penyebab & solusi |
|---|---|
| `redirect_uri_mismatch` | Redirect URI di Google Cloud harus persis Callback URL Supabase. |
| `Access blocked: app has not completed verification` / `403 access_denied` | Akun belum ditambahkan ke **Test users**, atau publish app. |
| Kembali ke `/masuk?error=oauth` | URL situs belum ada di Supabase **Redirect URLs** (lihat panduan Supabase langkah 4). |
| Setelah deploy, login kembali ke localhost | Ganti **Site URL** Supabase dan `NEXT_PUBLIC_SITE_URL` di Vercel ke URL produksi. |
