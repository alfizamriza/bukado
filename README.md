# Bukado (`kadolink`)

> Scan, buka, senyum. — Platform sewa template undangan digital, kartu ucapan, dan hadiah digital.

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (Auth, Database, Storage) · DOKU Checkout (Sandbox).

## Mulai

1. Salin `.env.example` → `.env.local`, isi nilainya (lihat `docs/panduan-supabase.md`).
2. Jalankan migrasi SQL di `supabase/migrations/` berurutan.
3. `npm install` lalu `npm run dev` → <http://localhost:3000>.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | server pengembangan |
| `npm run build` | build produksi |
| `npm run lint` | ESLint |
| `npm run typecheck` | cek tipe TypeScript |
| `npm test` | unit test (Vitest) |

## Dokumen

- `docs/tahap-1-rancangan.md` — rancangan database, RLS, alur, route, branding
- `docs/desain-beranda.html` — mockup desain beranda
- `docs/panduan-supabase.md`, `docs/panduan-google-oauth.md` — setup layanan

## Konfigurasi brand

Nama, tagline, logo, warna, font, dan domain ada di **`bukado.config.ts`**.
