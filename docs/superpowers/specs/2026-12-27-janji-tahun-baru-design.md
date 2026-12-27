# Desain: template "Janji Tahun Baru" (2027)

Tanggal: 27 Desember 2026 · Status: draf, menunggu persetujuan pemilik

## 1. Maksud

Kado tahun baru untuk pasangan. Pengirim mengajak penerima "melanjutkan sejarah baru berdua"
lewat surat yang ditandatangani dua pihak, menengok kenangan setahun per bulan, lalu menulis
harapan 2027. **Tanda tangan dan harapan penerima disimpan** dan bisa dilihat pengirim di
dashboard (pola strip photobooth).

## 2. Alur penerima (urutan tetap)

1. **Pembuka — Warp Field + kembang api.** `WarpFieldBackground` (ThreeUI, varian `streaks`,
   props sesuai brief: speed 15, streakOpacity 0.6, tileOpacity 0.9, fov 75, hue 0,
   saturation 1, brightness 1). Tombol "Buka" (gesture pertama → musik mulai). Kembang api
   (kanvas 2D di atas warp) meledak, lalu tulisan **"Happy New Year 2027"** muncul.
2. **Surat.** Isi surat dari pengirim + kalimat **"Apakah kamu siap untuk melanjutkan sejarah
   baru berdua?"**. Dua kolom tanda tangan: pengirim (sudah ditandatangani di editor) dan
   penerima (pad gambar jari/mouse, tombol ulang). "Tanda tangani" → tanda tangan penerima
   dikirim ke server.
3. **Kuil malam + kembang api.** `TempleNightScene` (varian `temple-night`) dengan kembang
   api **di belakang gedung** (lihat §4.2). Hujan, kabut, daun, wisp pointer tetap asli.
4. **Pop-up kaca ala iPhone:** "Apakah kamu melihat moment kita?" — tombol **Lihat** /
   **Nanti**. "Nanti" menutup pop-up; tombol kecil "Moment kita" tetap ada untuk membuka lagi.
5. **Rak buku per bulan** (gaya Complete Shelf, §4.3). Satu buku = satu bulan yang dipilih
   pengirim.
6. **"Mari menjelajah 2027 bersama"** + tombol **Star Portal** (`ShaderButtons`, mode dark,
   hue 0, saturation 1, brightness 1).
7. **Form harapan 2027** (textarea, maks. 500 karakter) → kirim ke server.
8. **Penutup:** ringkasan kedua tanda tangan + harapan, tombol "Ulangi dari awal".

Mode `preview` (editor) punya pemilih langkah. Mode `demo` tidak menyimpan apa pun; tombol
kirim diganti penjelasan "Di kado asli, ini terkirim ke pengirim."

## 3. Isi yang diedit pengirim

| Bagian | Field |
|---|---|
| pembuka | untuk (wajib), dari, judul (default "Happy New Year 2027") |
| surat | isi surat (textarea), pertanyaan (default "Apakah kamu siap untuk melanjutkan sejarah baru berdua?"), **tanda tangan pengirim** (field baru `signature`) |
| moment | teks pop-up (default "Apakah kamu melihat moment kita?") |
| buku | daftar 1–12 bulan: **bulan** (select Januari–Desember, tidak boleh dobel), judul, cerita singkat (maks. 400), foto 1–3 (4/5) |
| penutup | teks tombol (default "Mari menjelajah 2027 bersama"), petunjuk harapan |

Musik: `theme.music` / Spotify yang sudah ada (`music: true`). Tanpa PIN (keputusanku: alur
dibuka dengan tombol "Buka" agar musik dapat gesture; PIN tidak diminta).

**Field baru `signature`:** kanvas gambar di editor → PNG transparan → masuk alur unggah
gambar yang ada (bucket gambar projek). Validasi seperti field `image`.

## 4. Integrasi ThreeUI

Sumber diambil dari bundel resmi; SHA-256 tiap file sudah dicek cocok dengan brief.
Disalin apa adanya ke `src/templates/janji-tahun-baru/threeui/`. Perubahan hanya di batas host
dan dicatat di kepala file:

### 4.1 Versi Three.js
Projek memakai `three@0.188`. Sumber minta versi sendiri, dipasang sebagai alias npm:
- Warp Field → `three128` (`npm:three@0.128.0`, sumber memang mengimpor `three128`).
- Temple Night → `three149` (`npm:three@0.149.0`); satu-satunya ubahan: specifier impor
  `"three"` → `"three149"`.
- Star Portal (`imaginie-starfield.html`) dan Complete Shelf berjalan di iframe sendiri.
Semua dimuat **lazy** per langkah (`next/dynamic`, `ssr: false`) dan dibuang saat langkah
selesai (renderer/geometri/tekstur di-dispose sesuai sumber).

### 4.2 Kembang api di belakang kuil
Satu-satunya tambahan ke adegan Temple Night: sistem partikel kembang api (Points, additive)
di langit **di belakang** gedung (z di belakang arsitektur, sebelum pass bloom agar ikut
berpendar). Ditambahkan lewat hook kecil (`onSceneReady(scene, camera)`) yang tidak mengubah
geometri, shader, atau kamera asli.

### 4.3 Complete Shelf → rak bulan
HTML asli disalin ke `public/janji-tahun-baru/shelf.html`. Ubahan yang disetujui pemilik:
- array `BOOKS` diganti data bulan dari kado (dikirim host lewat `postMessage`, asal dicek);
  12 palet bulan disiapkan dari palet asli (warna sampul, foil).
- `chapters` → 3 halaman: foto 1, cerita, foto 2/3. Teks UI Inggris → Indonesia.
- importmap three 0.165 dari jsdelivr → salinan lokal di `public/janji-tahun-baru/vendor/`
  (tidak bergantung CDN pihak ketiga).
- Bagian landing lain (nav, footer, branding "Working Volumes") dihapus; gaya, 3D, dan
  interaksi buku tetap.

### 4.4 Star Portal
`imaginie-starfield.html` (sumber kanonik varian) di iframe; label tombol diganti teks
penutup; klik tombol → pesan ke host → langkah form harapan.

### 4.5 Performa HP
Bila `devicePixelRatio` tinggi + layar kecil atau FPS < 30 selama 2 detik: turunkan
pixel ratio renderer (maks. 1,5) dan jumlah partikel kembang api. Shader/pass tidak diubah.
`prefers-reduced-motion`: kembang api dikurangi, warp melambat.

## 5. Penyimpanan & keamanan

- **Tabel** `janji_responses`: id, project_id (FK cascade), kind (`signature` | `wish`),
  path (signature, nullable), text (wish, nullable, ≤ 500), created_at. RLS aktif: SELECT
  hanya pemilik projek / admin; tidak ada tulis untuk anon/authenticated.
- **Bucket privat** `janji-signatures` (PNG). Pemilik melihat lewat signed URL dari server.
- **Endpoint** `POST /api/janji/[slug]` (tanpa login), urutan sama dengan endpoint booth:
  cek origin → batas laju IP & projek (5/menit) → projek ada, template `janji-tahun-baru`,
  published, akses aktif → kuota (maks. 10 tanda tangan, 10 harapan per projek) → validasi:
  tanda tangan di-decode & ditulis ulang sharp (PNG, ≤ 1 MB, sisi ≤ 1200 px); harapan
  dipangkas, 1–500 karakter, teks biasa (ditampilkan tanpa HTML).
- **Dashboard** `/dashboard/projek/[id]`: kartu "Tanda tangan & harapan 2027" (gambar tanda
  tangan, teks harapan, waktu, tombol hapus).

## 6. Tujuan / non-tujuan / anti-tujuan

**Tujuan:** 8 langkah mulus di HP 375×812 dan desktop; editor mengisi semua termasuk tanda
tangan & bulan; tanda tangan + harapan muncul di dashboard pengirim; demo bermusik di katalog.

**Non-tujuan:** notifikasi email/WA ke pengirim; tanda tangan sebagai bukti hukum; lebih dari
satu penerima.

**Anti-tujuan:** harapan/tanda tangan bisa dibaca publik; endpoint bisa di-spam; adegan
ThreeUI diganti tiruan; HP menengah macet di langkah kuil.

## 7. Katalog

Nama "Janji Tahun Baru", slug `janji-tahun-baru`, kategori Hadiah. Harga **Rp1.500/hari**;
harga Selamanya: **belum ditentukan** (pemilik).

## 8. Kriteria selesai

tsc, eslint, vitest (spec + bulan unik + endpoint: akses, kuota, ukuran, non-gambar, teks
kosong/terlalu panjang), `next build` lulus. Uji browser: semua langkah di HP & desktop,
tanda tangan + harapan di kado `live` → tampil di dashboard; anon tidak bisa membaca (RLS +
bucket privat). Migrasi SQL dijalankan pemilik.
