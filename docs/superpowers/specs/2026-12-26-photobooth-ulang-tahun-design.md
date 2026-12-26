# Desain: template "Photobooth Ulang Tahun" (vintage maroon)

Tanggal: 26 Desember 2026 · Status: draf, menunggu persetujuan pemilik

## 1. Maksud & alasan

Template hadiah ulang tahun baru untuk Bukado. Pengirim menyiapkan kado berisi kenangan
bersama, lalu mengirim link ke orang yang berulang tahun. Puncaknya adalah **photobooth
bersama jarak jauh**: pengirim sudah lebih dulu berfoto, penerima melengkapi fotonya, dan
hasilnya **digabung jadi satu strip photobooth** yang **bisa diunduh keduanya**. Kado ditutup
dengan ucapan/surat dari pengirim.

Yang membuatnya istimewa (dibanding template Bukado lain): penerima **ikut berkontribusi**
dan hasilnya kembali ke pengirim. Gaya visual **vintage maroon** (lihat §6).

## 2. Alur penerima (urutan tetap)

1. **PIN** — layar kunci bergaya keypad. PIN 4–6 digit diatur pengirim (petunjuk opsional,
   mis. "tanggal jadian"). Salah → kotak bergetar. Benar → lanjut. *Hiasan, bukan pengaman*
   (data kado tetap terkirim ke browser); dijelaskan di bantuan editor.
2. **Pop-up kaset** — kaset beranimasi masuk, label tulisan tangan: judul "lagu favorit
   kita" (dapat diubah) + judul/penyanyi. Musik mulai di gesture pembuka PIN (pola
   `onFirstGesture`/SpotifyEmbed yang sudah ada). Tombol "Lanjut".
3. **Peta dunia** — peta dunia (proyeksi equirectangular, data daratan Natural Earth domain
   publik, disederhanakan & disematkan sebagai path SVG). Pin di titik koordinat tiap tempat,
   rute putus-putus antar-pin berurutan, foto polaroid melayang di atas pin (pola dari
   Buku Kenangan `MemoryMap`), kartu cerita saat pin dipilih, tur otomatis.
4. **Buku 3D** — pakai ulang `Book3D` + `pageArt` Buku Kenangan, digaya ulang maroon
   (sampul, halaman foto + keterangan + tanggal, mode datar/3D).
5. **Photobooth** (§4) — strip gabungan, unduh.
6. **Ucapan/surat** — surat tulisan tangan di kertas kotak-kotak, tanda tangan, tombol
   "Ulangi dari awal".

Navigasi: tombol "Lanjut" per bagian + indikator langkah kecil; bagian yang sudah dilewati
bisa diulang. Mode `preview` (editor) mulai langsung dari langkah 3 agar cepat diperiksa,
dengan pemilih langkah.

## 3. Isi yang diedit pengirim (spec editor)

| Bagian | Field |
|---|---|
| pembuka | untuk (nama, wajib), dari, PIN (4–6 digit, wajib), petunjuk PIN |
| kaset | judul label (default "lagu favorit kita"), judul lagu, penyanyi; musik lewat theme.music / theme.spotify (sudah ada) |
| peta | judul, daftar titik 1–8: nama tempat, **koordinat**, waktu, cerita, foto (4/5) |
| buku | sampul, subjudul, pembuka, halaman 1–12: foto (4/5), keterangan, tanggal; penutup |
| photobooth | judul strip (mis. "happy birthday, nadia"), tanggal, **foto pengirim 1 & 2** (3/4) |
| surat | isi surat (textarea panjang), tanda tangan |

**Koordinat:** belum ada tipe field angka/koordinat. Builder menambah tipe field baru
`coords` (atau `text` + validasi khusus) yang menerima "lat, lng" (format salinan Google
Maps, mis. `-6.2088, 106.8456`) **atau** link Google Maps yang memuat koordinat; disimpan
sebagai `{lat, lng}` tervalidasi (lat −90..90, lng −180..180). Bantuan: "Di Google Maps, klik
kanan lokasi → klik angka koordinat untuk menyalin."

**Foto pengirim:** field gambar biasa (unggah + cropper yang sudah ada). Tambahan: tombol
"Ambil dengan kamera" di editor memakai komponen kamera photobooth yang sama (§4) lalu masuk
ke alur unggah yang sama. Filter pengirim dipilih saat itu dan "dipanggang" ke fotonya.

## 4. Photobooth (inti fitur baru)

**Pendekatan terpilih: A — strip dirakit di browser, disimpan ke server.**

Alternatif yang ditimbang:
- **A (dipilih):** kanvas di browser merakit strip; penerima langsung unduh; strip yang sama
  dikirim ke server dan muncul di dashboard pengirim. Cepat, filter terlihat langsung.
- **B:** strip dirakit di server (sharp). Lebih lambat, filter tak terlihat langsung, tanpa
  keuntungan.
- **C:** tanpa server, penerima kirim manual via WA. Pengirim tidak otomatis melihat hasil —
  bertentangan dengan tujuan. Dicoret.

### 4.1 Alur penerima
1. Layar booth: tirai maroon, tampilan foto pengirim (2 frame) di strip yang setengah terisi.
2. "Mulai foto" → izin kamera depan (`getUserMedia`, `facingMode: "user"`, cermin di layar,
   tidak cermin di hasil — ikuti konvensi kamera depan: builder pilih, catat).
   Ditolak/tidak tersedia → fallback `<input type="file" accept="image/*" capture="user">`.
3. Hitung mundur 3-2-1 + kilat putih + bunyi rana (tanpa aset berhak cipta; sintesis WebAudio)
   untuk **2 frame**. Bisa ulang per frame.
4. **Filter** (berlaku ke frame penerima, pratinjau langsung): *Vintage Maroon* (duotone
   hitam–maroon dengan sorotan krem), *Halftone B&W* (titik raster), *Sepia photobooth*
   (sepia + vignette + grain), *Asli*. Diimplementasikan di kanvas (manipulasi piksel atau
   shader 2D sederhana); harus jalan di HP kelas menengah.
5. **Coretan sketsa:** menggambar dengan jari/mouse di atas strip — warna kuning krayon,
   putih, hitam, merah; ketebalan 2 level; undo; hapus semua. Stiker sederhana opsional
   (bintang, hati — digambar vektor sendiri) → keputusan builder.
6. "Selesai" → kanvas merakit strip final.
7. **Unduh** (PNG/JPG) tersedia segera. **Kirim ke {pengirim}** → unggah ke server; sukses →
   "Terkirim! {pengirim} bisa melihatnya." Unduh tetap bisa walau kirim gagal.

### 4.2 Tata letak strip
Strip vertikal ala photobooth: bingkai maroon bertekstur, 4 frame (urutan: pengirim 1,
penerima 1, pengirim 2, penerima 2 — builder boleh ubah bila lebih bagus), judul strip +
tanggal di kaki dengan huruf tulisan tangan, coretan krayon kuning. Ukuran keluaran ±
1200 × 3600 px (cukup untuk unduh & cetak kecil), JPEG kualitas ~0,85 (atau WebP).

### 4.3 Penyimpanan & keamanan (sisi server — wajib)
- **Tabel baru** `booth_strips`: id, project_id (FK cascade), path, bytes, width, height,
  created_at. RLS aktif: hanya pemilik projek (dan admin) bisa SELECT; tidak ada akses
  tulis untuk anon/authenticated.
- **Bucket baru privat** `booth-strips` (bukan publik — berisi wajah penerima). Pemilik
  melihat lewat **signed URL** berumur pendek yang dibuat server.
- **Endpoint unggah tamu** (route handler, mis. `POST /api/booth/[slug]`), tanpa login:
  - projek harus ada, `published_data` ada, akses `active` (pakai `projectAccess`), dan
    template-nya photobooth.
  - batas ukuran unggahan (mis. ≤ 6 MB), decode & **re-encode dengan sharp** (buang metadata,
    batasi piksel, tolak bukan-gambar), ukuran sisi maks. wajar.
  - **kuota per projek** (mis. maks. 10 strip; strip lama tidak terhapus otomatis — builder
    tentukan apakah tolak atau ganti yang tertua; usul: tolak dengan pesan jelas).
  - **batas laju** per IP + per projek (mis. 5/menit) agar tidak disalahgunakan.
  - simpan path `project_id/uuid.ext`, catat ke `booth_strips`.
- **Mode demo/preview:** tidak ada unggahan. Demo memakai foto pengirim contoh; tombol
  "Kirim" diganti penjelasan "Di kado asli, strip ini terkirim ke pengirim." Unduh tetap bisa.
- Penghapusan projek menghapus baris (cascade); file di bucket ikut dibersihkan oleh jalur
  hapus/purge yang ada atau ditambah (catat bila purge masih tertunda).

### 4.4 Sisi pengirim (dashboard)
Halaman detail projek (`/dashboard/projek/[id]`) mendapat kartu **"Strip photobooth"**:
daftar strip (gambar mini dari signed URL, waktu kirim), tombol **Unduh** dan **Hapus**.
Kosong → "Belum ada strip. Strip muncul setelah {penerima} berfoto." (Notifikasi email:
non-goal versi ini.)

## 5. Tujuan, non-tujuan, anti-tujuan

**Tujuan:** 6 langkah di atas berjalan mulus di HP (utama) dan desktop; strip gabungan bisa
diunduh penerima saat itu juga dan pengirim di dashboard; editor bisa mengisi semuanya
termasuk koordinat; template muncul di katalog dengan demo bermusik.

**Non-tujuan (versi ini):** notifikasi email/WA ke pengirim saat strip masuk; video/GIF
boomerang; lebih dari satu penerima; PIN sebagai pengaman sungguhan; peta berpetak (tiles)
atau zoom bebas.

**Anti-tujuan (gagal walau "jalan"):** foto penerima bisa dilihat publik / ditebak URL-nya;
endpoint unggah bisa dipakai spam tanpa batas; kamera tidak jalan di HP dan tidak ada
fallback; tampilan terasa template generik, bukan vintage maroon; memakai aset berhak cipta
(lagu, foto, font berlisensi tertutup, karya seni dari referensi).

## 6. Gaya visual (vintage maroon)

Dari referensi pengguna: latar **merah maroon** bertekstur (≈ `#7a1712`–`#8e1b14`), foto
**halftone hitam-putih**, **coretan krayon kuning** (≈ `#f2b233`) berbentuk spiral/bintang,
**tulisan tangan** (Caveat sudah tersedia), **kertas kotak-kotak**, aksen **piringan hitam**,
**filmstrip oranye**, kertas sobek + bintang merah, label ala notifikasi/stiker. Font dari
`next/font/google` yang ada (Caveat, Playfair, dll.). Referensi hanya inspirasi gaya: tidak
menyalin karya seni, foto, atau tata letak spesifik dari gambar referensi.

## 7. Batasan

- Next.js 16 (cacheComponents, proxy.ts), React 19 lint rules, Supabase RLS di semua tabel,
  secret hanya di server, upload lewat server (service role) — mengikuti pola projek.
- Kamera butuh HTTPS (Vercel OK; localhost OK).
- Three.js sudah terpasang (Buku Kenangan); peta dunia tanpa pustaka peta tambahan.
- Ikuti pola template yang ada: `spec.ts`, `Component.tsx`, `styles.ts`, `Thumbnail.tsx`,
  registry, migrasi baris template, musik demo orisinal di `public/audio/demo/`, tes spec.
- `TemplateProps` saat ini tidak membawa identitas projek; mode `live` perlu tahu slug
  untuk endpoint unggah → tambah prop opsional (mis. `giftSlug`) yang diisi halaman `/[slug]`.

## 8. Keputusan yang diserahkan ke builder (catat di PR/catatan)

Nama template & slug (usul: "Photobooth Ulang Tahun", `photobooth-ultah`, kategori Hadiah
Digital / Kartu Ucapan); harga (usul selevel Buku Kenangan: Rp2.000/hari, Selamanya
Rp199.000); detail animasi tiap langkah; format keluaran strip; urutan frame; stiker; angka
pasti batas laju/kuota; cermin kamera.

## 9. Kriteria selesai

- tsc, eslint, vitest (tes spec + validasi koordinat + endpoint unggah: akses, kuota, batas
  ukuran, tolak non-gambar) dan `next build` lulus.
- Uji browser: alur 6 langkah di HP 375×812 dan desktop; kamera + fallback file; filter &
  coretan; unduh strip; kirim strip di kado `live` → muncul di dashboard pengirim; anon tidak
  bisa membaca strip (RLS + bucket privat).
- Migrasi SQL baru dijalankan pemilik (seperti migrasi sebelumnya).
