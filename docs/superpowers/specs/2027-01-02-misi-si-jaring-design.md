# Desain: template "Misi Si Jaring"

Tanggal: 2 Januari 2027 · Status: draf, menunggu persetujuan pemilik
Papan konsep: [konsep-misi-si-jaring.html](../../konsep-misi-si-jaring.html)

## 1. Maksud

Kado ulang tahun untuk pasangan berbentuk permainan pendek. Penerima menyelesaikan misi
bersama Si Jaring, lalu mendapat ucapan dan undangan makan malam. Lama main sekitar 4–6 menit.

## 2. Tokoh dan gaya

- **Si Jaring** orisinal: anak laba-laba bertudung merah, empat mata bulat, mulut terlihat,
  syal krem, baju hitam, lambang hati berkaki delapan.
- Tidak memakai nama, kostum, logo, atau gambar Spider-Man/Marvel, dan tidak memakai gambar
  stiker referensi. Tidak ada pola jaring di kostum dan tidak ada topeng bermata putih lancip.
- Dunia bergaya komik tinta: garis hitam, arsiran, gedung abu-abu, langit krem atau merah.
  Tokoh tampil sebagai stiker datar bergaris putih yang berayun di dunia 3D.

## 3. Alur penerima

1. **Pembuka.** Peta kota piksel dengan empat titik misi. Tombol "Mulai misi" (sentuhan
   pertama, jadi musik boleh diputar). Gulir: kamera turun dari atas kota ke gang.
2. **Misi 1, kotak perkakas.** Foto benda dari pengirim tampil sebagai kartu "Dicari".
   Benda itu tersembunyi di kotak 3D di bawah 14 perkakas. Seret untuk menyingkirkan, ketuk
   benda yang benar. Salah ketuk: Si Jaring menggeleng. Petunjuk muncul setelah 25 detik.
   Selesai: kartu "Misi 1 selesai", kamera berayun ke atap.
3. **Misi 2, kuis dan lilin.** "Kamu tahu hari ini hari apa?" dengan tiga pilihan: nama hari
   saat kado dibuka (menurut jam perangkat), "Hari ulang tahunku!", "Gak tahu". Yang benar
   adalah nama hari. Pilihan lain mendapat balasan lucu dan boleh mencoba lagi. Setelah
   benar, Si Jaring tertawa dan kue muncul. Lilin ditiup lewat mikrofon atau diketuk.
4. **Misi 3, lorong waktu.** Lorong jaring seperti video referensi. Gulir untuk maju; foto
   kenangan tergantung di dinding, lantai, dan langit-langit, dan bisa diketuk untuk melihat
   cerita. Lima pecahan jam melayang di antaranya. Setelah semua diambil, jam menyatu dan
   lorong berubah dari hitam ke krem. Pecahan yang terlewat mendekat sendiri di ujung lorong,
   sehingga penerima tidak pernah buntu.
5. **Ucapan.** "Selamat ulang tahun ya, sayang" beserta pesan dari pengirim.
6. **Undangan makan malam (opsional).** Tanggal, jam, tempat, catatan, lalu tanda tangan
   setuju. Ada tombol "Nanti kukabari" yang tidak mengirim apa pun.
7. **Penutup.** Si Jaring berayun pergi; tombol "Main lagi".

Mode demo tidak menyimpan apa pun. Mode pratinjau editor punya pemilih misi.

## 4. Isi yang diedit pengirim

| Bagian | Isi | Bisa dimatikan |
|---|---|---|
| Pembuka | untuk (wajib), dari, judul misi | tidak |
| Misi 1 | foto benda (wajib), nama benda, petunjuk | ya |
| Misi 2 | pertanyaan, balasan untuk tiap pilihan, jumlah lilin 1–9 | ya |
| Misi 3 | 1–12 foto dengan judul dan cerita singkat | ya |
| Ucapan | judul, pesan (wajib) | tidak |
| Undangan | tanggal dan jam, tempat, link peta, catatan, teks setuju | ya |

Musik memakai sistem yang sudah ada.

## 5. Cara membuatnya

| Pilihan | Untung | Rugi |
|---|---|---|
| **A. Satu mesin Three.js, tiga dunia (dipilih)** | perpindahan misi mulus, satu kanvas, efek dipakai bersama | mesin perlu ditulis khusus |
| B. Satu kanvas per misi | tiap misi terpisah | perpindahan terputus, boros memori di HP |
| C. Gambar 2D dengan CSS | ringan | keenam teknik tidak bisa dipakai; lorong kurang terasa |

Pilihan A adalah usulan saya dan ikut disetujui lewat dokumen ini. Tingkat kualitas dan
penurunan otomatis (`quality.ts`) serta cara kerja efek dicontoh dari Kebun Bunga, tanpa
mengubah Kebun Bunga.

| Teknik | Dipakai untuk |
|---|---|
| Procedural instancing | gedung, jendela, perkakas, garis lorong, konfeti |
| PBR textures | logam perkakas, aspal dan atap basah (dibuat lewat kode) |
| Planar reflections | atap basah di misi 2 |
| Emissive bloom | lilin, jendela, pecahan jam |
| Volumetric light | lampu gang dan bulan |
| Color grading | nada tinta: hitam, abu-abu, krem, dengan merah dipertahankan |

Garis tinta dan arsiran dibuat lewat shader di lintasan akhir. HP lemah: tanpa pantulan dan
cahaya volumetrik. Tanpa WebGL atau dengan gerakan dikurangi: versi 2D dengan alur misi yang sama.

## 6. Penyimpanan dan keamanan

- Tanda tangan memakai tabel `janji_responses`, bucket privat `janji-signatures`, dan endpoint
  `/api/janji/[slug]` yang sudah ada. Endpoint ditambah izin untuk template ini, khusus jenis
  tanda tangan. Pemeriksaan asal, batas laju, kuota, dan isi gambar tetap berlaku.
- Judul kartu di dashboard menyesuaikan template: "Undangan disetujui".
- Migrasi SQL hanya menambah satu baris template. **Dijalankan sendiri oleh pemilik.**
- Mikrofon hanya diminta setelah penerima menekan "Tiup pakai mikrofon". Suara tidak direkam
  dan tidak dikirim.

## 7. Bukan tujuan dan yang harus dihindari

Bukan tujuan: skor, batas waktu, notifikasi email/WA, lebih dari satu penerima.
Hindari: penerima buntu di satu misi; kemiripan dengan Spider-Man; HP menengah tersendat.

## 8. Katalog

Nama "Misi Si Jaring", slug dan kunci `misi-si-jaring`, kategori Hadiah Digital. Usulan harga
Rp3.000/hari dan Selamanya Rp149.000, bisa diubah di admin.

## 9. Kriteria selesai

- Tes, eslint, typecheck, dan `next build` lolos.
- Semua misi bisa diselesaikan di 375×812 dan desktop, dengan sentuhan, tetikus, dan papan ketik.
- Versi tanpa WebGL dan gerakan dikurangi bisa diselesaikan sampai penutup.
- Waktu gambar per frame di laptop ini di bawah 8 ms pada kualitas tinggi.

## Hasil pembuatan (2 Januari 2027)

- Tokoh dan latar memakai gambar buatan pengguna sendiri (`public/misi-si-jaring/`), menggantikan gambar SVG di papan konsep.
- Foto lorong boleh 1–12. Setelah lima pecahan jam terkumpul, penerima menekan "Satukan jamnya", jadi masih bisa melihat-lihat dulu.
- Diukur di laptop ini (kanvas 1153×1362, layar lebih dari 100 Hz, server dev): jarak antarframe tengah 6–9 ms di kota dan lorong, sekitar 11 ms di atap karena pantulan. Target 8 ms belum tercapai di atap.
