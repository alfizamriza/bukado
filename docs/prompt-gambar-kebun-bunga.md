# Prompt gambar: Kebun Bunga

Semua gambar template ini ada di `public/kebun-bunga/` dan sudah terisi ilustrasi bawaan, jadi template langsung bisa dipakai. Bila ingin menggantinya dengan gambar dari generator (ChatGPT, Gemini, Midjourney, dan sejenisnya), pakai prompt di bawah, lalu simpan dengan **nama file yang sama**. Kode tidak perlu diubah.

## Cara memakai

1. Salin **Gaya bersama**, lalu tempel prompt aset di bawahnya dalam satu pesan.
2. Buat semua aset dalam satu percakapan. Setelah bunga pertama cocok, lampirkan gambar itu dan tambahkan kalimat: `Match the exact style, line weight and lighting of the attached image.`
3. Minta ukuran 1024 × 1024 (atau rasio yang tertulis), lalu kecilkan ke ukuran akhir di tabel.
4. Simpan sebagai `.webp`. Satu bunga sebaiknya di bawah 90 KB.
5. Setelah mengganti file, muat ulang halaman dengan Ctrl+Shift+R.

Perintah untuk mengecilkan dan mengubah ke WebP (contoh satu file, jalankan dari folder projek):

```powershell
node -e "require('sharp')('C:/Users/NAMA/Downloads/daisy.png').resize(512,512,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).webp({quality:82}).toFile('public/kebun-bunga/bunga-daisy.webp')"
```

Yang membuat gambar gagal dipakai:

- **Latar kotak-kotak palsu.** Sebagian generator menggambar motif catur, bukan latar transparan sungguhan. Buka file di atas warna lain untuk memastikan.
- **Bayangan atau cahaya di sekeliling objek.** Tepi gambar dipotong tajam di taman 3D, jadi bayangan lembut berubah menjadi bercak.
- **Objek menyentuh tepi kanvas.** Sisakan ruang kosong kira-kira 3% di setiap sisi.

Gambar normal dan kekasaran (PBR) **tidak perlu dibuat**. Keduanya dihitung otomatis dari gambar saat taman dimuat, termasuk dari gambar pengganti.

## Gaya bersama

```text
Hand-drawn colored pencil and soft watercolor illustration, storybook style. Visible fine pencil strokes that follow the form, gentle paper grain, slightly uneven hand-drawn outline in a darker shade of the same color (never black). Soft pastel palette: blush pink, poppy red, lilac, butter yellow, sky blue, cream white, fresh leaf green. Flat, even daylight, no cast shadow, no glow, no gradient background. One single subject, centered, fully visible, filling about 94% of the canvas. Clean sharp edges on a fully transparent background (real alpha channel, PNG). No text, no watermark, no frame, no extra objects.
```

Untuk aset yang tertulis "tanpa transparan", ganti bagian `on a fully transparent background (real alpha channel, PNG)` dengan `filling the whole canvas edge to edge`.

## Bunga (512 × 512, transparan)

Semua bunga harus tampak **lurus dari depan atau atas** dan hanya kepala bunga, tanpa tangkai dan daun. Di taman, gambar ini diputar ke segala arah.

| File | Prompt |
| --- | --- |
| `bunga-daisy.webp` | `A single daisy flower head seen straight from above, about 20 slim white petals with faint lavender-grey pencil shading, domed golden yellow center with tiny dots. Flower head only, no stem, no leaves.` |
| `bunga-poppy.webp` | `A single red poppy flower head seen straight from above, 5 to 6 broad overlapping ruffled petals in warm coral red, dark plum stamens in a ring around a small green seed pod. Flower head only, no stem, no leaves.` |
| `bunga-peony.webp` | `A single full peony flower head seen straight from above, many dense layered ruffled petals in rose pink, lighter at the edges and deeper pink toward the center. Flower head only, no stem, no leaves.` |
| `bunga-kosmos.webp` | `A single cosmos flower head seen straight from above, 8 wide petals in soft lilac purple with fine lengthwise veins and lightly notched tips, small golden center. Flower head only, no stem, no leaves.` |
| `bunga-kuning.webp` | `A single buttercup flower head seen straight from above, 5 round overlapping glossy petals in warm butter yellow with soft ochre veins, small green and gold center. Flower head only, no stem, no leaves.` |
| `bunga-biru.webp` | `A single forget-me-not flower head seen straight from above, 5 rounded petals in clear sky blue, white star around a tiny yellow center. Flower head only, no stem, no leaves.` |
| `bunga-putih.webp` | `A small round cluster of five creamy white jasmine blossoms seen straight from above, each with 5 rounded petals and a small golden center, blossoms touching each other with no gaps. Blossoms only, no stem, no leaves.` |

## Tanaman tegak (512 × 512, transparan)

Pangkal batang harus berada di **tengah bawah** kanvas, karena dari sana gambar ditancapkan ke tanah.

| File | Prompt |
| --- | --- |
| `lavender.webp` | `Three upright lavender stems growing from one point at the bottom center, slim green stems, dense violet purple flower spikes, slightly different heights, gently fanning out. Side view.` |
| `rumpun-rumput.webp` | `A loose tuft of tall grass growing from one point at the bottom center, about 20 slender blades in several fresh greens, curving softly outward. Side view.` |
| `daun.webp` | `A single leafy sprig, stem starting at the bottom center and pointing straight up, 8 to 10 small oval leaves in soft sage and fresh green. Side view.` |

## Kupu-kupu (512 × 512, transparan)

Harus **simetris kiri dan kanan** dengan badan tepat di tengah, karena kepakan sayap dibuat dengan mempersempit gambar ke tengah.

| File | Prompt |
| --- | --- |
| `kupu-merah-muda.webp` | `A butterfly seen straight from above, wings fully open, perfectly symmetrical left and right, slim body exactly on the vertical center line, head pointing up. Rose pink wings with lighter pink panels and fine darker veins.` |
| `kupu-ungu.webp` | `A butterfly seen straight from above, wings fully open, perfectly symmetrical left and right, slim body exactly on the vertical center line, head pointing up. Lilac purple wings with pale lavender panels and fine darker veins.` |
| `kupu-kuning.webp` | `A butterfly seen straight from above, wings fully open, perfectly symmetrical left and right, slim body exactly on the vertical center line, head pointing up. Butter yellow wings with cream panels and fine ochre veins.` |

## Benda di kebun (transparan)

| File | Ukuran | Prompt |
| --- | --- | --- |
| `surat.webp` | 640 × 455 | `A closed cream paper envelope seen straight from the front, landscape 7:5, pointed flap closed with a round red wax seal with a small heart, a small sprig of lavender tucked under the seal. No writing.` |
| `mikrofon.webp` | 455 × 640 | `A vintage studio microphone seen straight from the front, portrait 5:7, rounded rose pink body with vertical grille slots, silver band across the middle with a tiny red heart, short white stand on a round base.` |
| `piringan.webp` | 640 × 498 | `A square pink record sleeve decorated with a few daisies, poppies and lilac flowers, with a magenta vinyl record sliding halfway out on the right side, seen straight from the front, landscape 9:7. No text on the sleeve.` |

Foto polaroid dan buket tidak perlu digambar. Keduanya dirangkai otomatis dari foto dan pilihan bunga pembuat kado.

## Aset yang diwarnai oleh kode (transparan)

Dua gambar ini harus **putih sampai abu-abu muda saja**. Warnanya ditambahkan kode, misalnya pita ungu atau merah sesuai pilihan di editor. Ganti kalimat palet di Gaya bersama dengan `Only white and very light grey, no other color.`

| File | Ukuran | Prompt |
| --- | --- | --- |
| `kelopak.webp` | 256 × 256 | `A single loose flower petal, rounded teardrop shape, upright, slightly cupped, white with soft light grey pencil veins. Only white and very light grey, no other color.` |
| `pita.webp` | 512 × 336 | `A tied satin ribbon bow seen straight from the front, landscape 3:2, two full loops, knot on the vertical center line at about one third from the top, two tails hanging down. White with soft light grey pencil folds. Only white and very light grey, no other color.` |

## Latar (tanpa transparan)

| File | Ukuran | Prompt |
| --- | --- | --- |
| `rumput.webp` | 512 × 512 | `Seamless tileable texture of short soft meadow grass seen straight from above, fresh light green with small pencil strokes in slightly lighter and darker green, even brightness everywhere, no flowers, no large shapes, edges must tile perfectly on all four sides.` |
| `awan.webp` | 1024 × 512 | `Seamless horizontally and vertically tileable greyscale cloud map, soft wispy horizontal streaks of cloud, white clouds on black, low contrast, painterly pencil texture. Greyscale only.` |

`awan.webp` tidak dilihat langsung. Kode memakainya untuk menentukan letak awan, lalu mewarnainya sesuai palet langit.

## Foto contoh untuk demo (tanpa transparan)

Hanya tampil di demo dan pratinjau editor. Kado yang sudah terbit memakai foto pembuatnya. Pakai tokoh ilustrasi rekaan, bukan foto orang sungguhan tanpa izin.

Ukuran `contoh-1` sampai `contoh-5`: 576 × 720 (rasio 4:5). `contoh-berdua`: 720 × 900 (rasio 4:5).

| File | Prompt |
| --- | --- |
| `contoh-1.webp` | `An illustrated couple seen from behind, sitting on a hill watching an orange sunset over lilac mountains, portrait 4:5.` |
| `contoh-2.webp` | `An illustrated couple seen from behind, sitting on a sandy beach under a pink parasol, calm blue sea, portrait 4:5.` |
| `contoh-3.webp` | `A picnic seen from above, red and white checkered blanket on green grass, a few colorful flowers around it, portrait 4:5.` |
| `contoh-4.webp` | `An illustrated couple seen from behind, looking at a city skyline at night with a crescent moon and stars, portrait 4:5.` |
| `contoh-5.webp` | `Two coffee mugs side by side on a wooden table, one pink and one blue, gentle steam, a daisy on the wall behind, portrait 4:5.` |
| `contoh-berdua.webp` | `Close portrait of a fictional happy Indonesian adult couple leaning their heads together and smiling, both faces large and centered in the upper two thirds, a daisy in her hair, plain peach background, portrait 4:5.` |

`contoh-berdua.webp` disusun ulang dari ribuan kelopak, jadi wajah harus besar, latarnya polos, dan warnanya kontras. Saran yang sama berlaku untuk foto berdua yang diunggah pembuat kado.

## Gambar sampul katalog

`taman-hati.webp` (900 × 1200) adalah tangkapan layar pembuka taman. Gambar ini dipakai di katalog dan di tampilan tanpa 3D. Bila gambar bunga diganti, ambil ulang tangkapannya supaya sampul tetap cocok dengan isinya, atau buat dengan prompt ini (tanpa transparan):

```text
A flower garden shaped like a big heart seen straight from above, packed with pink peonies, red poppies, lilac cosmos, yellow buttercups and blue forget-me-nots, bordered by white daisies, on a light green meadow with a few scattered flowers. The heart fills the upper two thirds, plain grass in the lower third, portrait 3:4.
```

## Suara

`contoh-suara.wav` adalah senandung buatan untuk demo. Untuk menggantinya, pakai WAV mono 16 kHz 16-bit dengan nama yang sama.
