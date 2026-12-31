# Tahap 1 — Rancangan Bukado (projek `kadolink`)

> Brand tampil: **Bukado** — "Scan, buka, senyum."
> Status: **draf revisi 2 (jawaban user sudah dimasukkan), menunggu persetujuan**. Belum ada kode yang ditulis.
> Branding terpilih: **Opsi B — Lavender Kado**, gaya visual ilustrasi flat + animasi scroll (lihat 7.1 dan `docs/desain-beranda.html`).

Dokumen ini berisi: (1) arsitektur & keputusan teknis, (2) rancangan database + RLS,
(3) aturan masa aktif & pembayaran, (4) sistem template, (5) struktur folder,
(6) daftar halaman/route, (7) dua opsi branding, (8) pertanyaan terbuka.

---

## 1. Arsitektur & keputusan teknis

| Lapisan | Pilihan | Catatan |
|---|---|---|
| Framework | Next.js versi stabil terbaru (App Router) + TypeScript strict | Versi pasti dicek via `npm view next version` saat setup (tahap 2). Lingkungan lokal: Node 24.16, npm 11.13. |
| Styling | Tailwind CSS (v4, konfigurasi via CSS `@theme`) | Token warna & font dibaca dari `bukado.config.ts`. |
| Auth | Supabase Auth: email + kata sandi, Google OAuth | Paket `@supabase/ssr` (cookie session, server components). |
| Database | Supabase Postgres, RLS aktif di **semua** tabel | Migrasi SQL di `supabase/migrations/`. |
| Storage | Supabase Storage | Bucket terpisah untuk media user, thumbnail template, musik. |
| Pembayaran | Midtrans Snap, mode Sandbox | Status lunas **hanya** dari webhook (HTTP Notification). |
| QR | Library QR di sisi klien (mis. `qr-code-styling` / `qrcode` + SVG kustom) | Unduh PNG & SVG. Bingkai dekoratif di luar *quiet zone*. |
| Gambar | Crop di browser (`react-easy-crop`), kompres ke WebP di browser (canvas) + validasi ulang di server | Batas ukuran & jenis file dicek dua kali (klien dan kebijakan bucket). |
| Tes | Vitest (unit: harga, signature, masa aktif, skema) + Playwright (alur end-to-end) | Tiap tahap ditutup dengan tes yang lulus. |
| Deploy (usulan) | Vercel + Supabase Cloud | Dibahas di tahap 8. |

Prinsip:
- **Server adalah sumber kebenaran**: harga, status lunas, masa aktif, dan role admin selalu dihitung/dicek di server.
- Operasi sensitif (buat order, terapkan pembayaran, publish, aksi admin) berjalan lewat Server Actions / Route Handlers yang memakai klien Supabase **service role** hanya di server, setelah validasi.
- Semua secret di `.env.local`; `.env.example` berisi nama variabel tanpa nilai.

---

## 2. Rancangan database

Semua waktu disimpan `timestamptz` (UTC), ditampilkan dalam WIB. Uang disimpan sebagai
`integer` rupiah (tanpa desimal; Midtrans memakai IDR bulat).

### 2.1 Enum

```sql
create type user_role      as enum ('user', 'admin');
create type order_status   as enum ('pending', 'paid', 'failed', 'expired', 'cancelled', 'refunded');
create type order_kind     as enum ('new', 'extend');
create type promo_type     as enum ('percent', 'fixed');
```

Status projek **tidak disimpan sebagai kolom bebas**; dihitung dari data (lihat 3.3) agar tidak
pernah tidak sinkron.

### 2.2 Tabel

**`profiles`** — satu baris per user (dibuat otomatis oleh trigger saat daftar)
| kolom | tipe | catatan |
|---|---|---|
| id | uuid PK → `auth.users.id` | |
| full_name | text | |
| avatar_url | text | |
| role | user_role, default `'user'` | hanya bisa diubah lewat service role / SQL |
| created_at | timestamptz | |

**`categories`**
| kolom | tipe | catatan |
|---|---|---|
| id | uuid PK | |
| slug | text unique | `undangan`, `ucapan`, `hadiah` |
| name | text | "Undangan Digital", dst. |
| sort_order | int | |
| is_active | bool | |

**`templates`**
| kolom | tipe | catatan |
|---|---|---|
| id | uuid PK | |
| slug | text unique | dipakai di URL katalog/demo |
| component_key | text unique | kunci ke registry komponen React di kode |
| category_id | uuid → categories | |
| name, description | text | |
| thumbnail_path | text | path di bucket `template-thumbnails` |
| price_per_day | int | harga dasar per hari (Rp), diatur admin |
| lifetime_price | int null | harga paket Selamanya, diatur admin; null = paket Selamanya tidak tersedia untuk template ini |
| promo_percent | int (0–90), default 0 | diskon tampilan di katalog (harga coret), diatur admin |
| promo_until | timestamptz null | batas diskon katalog; null = tanpa batas |
| is_visible | bool | tampil/sembunyi di katalog |
| sort_order | int | |
| created_at, updated_at | timestamptz | |

**`packages`** — paket durasi
| kolom | tipe | catatan |
|---|---|---|
| id | uuid PK | |
| code | text unique | `7d`, `30d`, `1y`, `lifetime` |
| name | text | "7 Hari", "30 Hari", "1 Tahun", "Selamanya" |
| duration_days | int null | 7 / 30 / 365; null untuk Selamanya |
| is_lifetime | bool | `true` untuk paket Selamanya (`duration_days` null, harga dari `templates.lifetime_price`) |
| discount_percent | int (0–90) | potongan paket dari `hari × harga_per_hari`, diatur admin |
| is_active | bool | |
| sort_order | int | |

**`custom_duration_rules`** (satu baris, konfigurasi) — `min_days` (default 1), `max_days` (null = tanpa batas atas), `discount_percent` opsional untuk custom; diatur admin.

**`music_tracks`** — daftar musik yang boleh dipilih di editor
| id | title | artist | file_path | duration_sec | is_active | sort_order |

**`promo_codes`**
| kolom | tipe | catatan |
|---|---|---|
| id | uuid PK | |
| code | citext unique | tidak peka huruf besar/kecil |
| type | promo_type | persen / nominal tetap |
| value | int | |
| min_amount | int | minimal belanja |
| max_uses | int null | null = tanpa batas |
| max_uses_per_user | int, default 1 | |
| used_count | int | dinaikkan hanya saat order **lunas** |
| valid_from, valid_until | timestamptz | |
| is_active | bool | |

**`projects`** — satu link hadiah/undangan milik user
| kolom | tipe | catatan |
|---|---|---|
| id | uuid PK | |
| user_id | uuid → profiles | |
| template_id | uuid → templates | |
| title | text | nama internal di dashboard |
| slug | citext unique null | slug yang sedang tayang |
| draft_slug | citext null | slug baru pilihan user; baru berlaku saat klik **Publish** |
| draft_data | jsonb | isi editor, autosave |
| published_data | jsonb null | salinan saat "Publish"; halaman publik hanya membaca ini |
| qr_config | jsonb | bentuk, warna, logo QR |
| pending_days | int, default 0 | hari yang sudah dibayar tapi belum berjalan |
| publish_deadline | timestamptz null | `paid_at + 30 hari` dari pembayaran pertama |
| first_published_at | timestamptz null | awal masa aktif |
| last_published_at | timestamptz null | |
| active_until | timestamptz null | akhir masa aktif |
| is_lifetime | bool, default false | `true` setelah paket Selamanya lunas; `active_until` diabaikan |
| purge_after | timestamptz null | `active_until + 30 hari`; setelah ini data dihapus |
| disabled_at | timestamptz null | diisi admin saat menonaktifkan |
| disabled_reason | text null | |
| created_at, updated_at | timestamptz | |

**`orders`**
| kolom | tipe | catatan |
|---|---|---|
| id | uuid PK | |
| order_code | text unique | `order_id` yang dikirim ke Midtrans, mis. `BKD-20261225-XXXXXX` |
| user_id | uuid → profiles | |
| project_id | uuid → projects | projek dibuat (status menunggu bayar) saat order baru dibuat |
| kind | order_kind | baru / perpanjang |
| package_id | uuid null | null = custom |
| days | int | |
| price_per_day | int | snapshot harga saat order |
| subtotal | int | |
| discount_amount | int | dari paket + promo |
| promo_code_id | uuid null | |
| gross_amount | int | total yang wajib dibayar; dicocokkan dengan webhook |
| status | order_status | |
| snap_token, snap_redirect_url | text | |
| midtrans_transaction_id, payment_type | text | diisi dari webhook |
| paid_at | timestamptz null | |
| expires_at | timestamptz | batas bayar Snap |
| created_at, updated_at | timestamptz | |

**`payment_notifications`** — log mentah semua webhook (untuk audit & idempotensi)
| kolom | tipe | catatan |
|---|---|---|
| id | bigserial PK | |
| order_code | text | |
| transaction_id | text | |
| transaction_status | text | `settlement`, `capture`, `pending`, `expire`, dst. |
| fraud_status | text null | |
| status_code | text | |
| gross_amount | text | persis seperti dikirim Midtrans |
| signature_valid | bool | |
| amount_valid | bool | |
| raw | jsonb | |
| processed_at | timestamptz null | |
| received_at | timestamptz | |
| | | **unique (order_code, transaction_id, transaction_status)** |

**`promo_redemptions`** — `(promo_code_id, user_id, order_id unique)`, dibuat saat order lunas.

**`project_daily_views`** — `(project_id, day date, views int)`, PK gabungan. Ditambah lewat fungsi
`increment_view(project_id)` (security definer) yang dipanggil server saat link dibuka (bot diabaikan).

**`media`** — `id, user_id, project_id, storage_path, mime, size_bytes, width, height, created_at`.

**`project_slug_history`** — `old_slug citext PK, project_id, replaced_at`. Saat slug diganti dan dipublish, slug lama masuk ke sini dan **dialihkan (308)** ke slug baru, sehingga QR lama tetap berfungsi. Slug unik di gabungan `projects.slug`, `projects.draft_slug`, dan `project_slug_history.old_slug`. Riwayat ikut terhapus saat projek di-purge.

**`admin_audit_logs`** — `id, admin_id, action, target_table, target_id, payload jsonb, created_at`.

### 2.3 Fungsi & trigger database

| Nama | Fungsi |
|---|---|
| `handle_new_user()` trigger | membuat baris `profiles` saat user baru daftar |
| `is_admin()` security definer, `stable` | `true` jika `profiles.role = 'admin'` untuk `auth.uid()`; dipakai di kebijakan RLS |
| `protect_profile_role()` trigger | menolak perubahan kolom `role` kecuali oleh service role |
| `apply_paid_order(order_code, ...)` security definer | **satu-satunya** jalur yang menandai order lunas. Dalam satu transaksi: `update orders set status='paid' ... where status <> 'paid' returning` (baris terkunci → webhook dobel tidak diproses dua kali), lalu menambah hari ke projek (lihat 3.2), mencatat promo. Hanya bisa dipanggil service role. |
| `publish_project(project_id)` security definer | cek kepemilikan, cek hak (pending_days > 0 atau masih aktif), cek `publish_deadline`, salin `draft_data` → `published_data`, mulai masa aktif di publish pertama, kunci slug |
| `increment_view(project_id)` | upsert `project_daily_views` |
| `start_overdue_projects()` + pg_cron per jam | projek lunas yang belum publish sampai `publish_deadline` → masa aktif dimulai otomatis: `active_until = publish_deadline + pending_days` (status juga dihitung *lazy* saat link/dashboard dibuka, jadi tidak bergantung jadwal cron) |
| `list_media_purge()`, `claim_media_purge()` + Vercel Cron harian | hapus foto (bukan projek) setelah masa simpan lewat; lihat `docs/panduan-hapus-foto.md` |
| `project_status` (view / fungsi) | menghitung status (lihat 3.3) |

### 2.4 RLS (semua tabel `enable row level security`)

| Tabel | anon | user login | admin |
|---|---|---|---|
| profiles | – | select/update **miliknya** (tanpa kolom `role`) | select semua |
| categories | select `is_active` | select `is_active` | semua aksi |
| templates | select `is_visible` | select `is_visible` | semua aksi |
| packages, custom_duration_rules | select aktif | select aktif | semua aksi |
| music_tracks | select aktif | select aktif | semua aksi |
| promo_codes | – | – (dicek lewat server action) | semua aksi |
| projects | – (halaman publik dibaca server, bukan langsung oleh browser) | select/update **miliknya**, hanya kolom `title`, `slug` (sebelum publish), `draft_data`, `qr_config`; insert/delete ditolak (lewat server) | select semua; update lewat server action ber-audit |
| orders | – | select **miliknya**; insert/update ditolak (dibuat server, dilunasi webhook) | select semua |
| payment_notifications | – | – | select |
| promo_redemptions | – | select miliknya | select |
| project_daily_views | – | select untuk projek miliknya | select |
| media | – | select/insert/delete miliknya | select |
| admin_audit_logs | – | – | select |

Storage:
| Bucket | Baca | Tulis |
|---|---|---|
| `project-media` (public read, path tak tertebak `user_id/project_id/uuid.webp`) | publik (agar tampil di link) | hanya ke folder `auth.uid()/…`; jenis `image/webp, image/jpeg, image/png`; maks ukuran per file (usul 2 MB setelah kompres) |
| `template-thumbnails` | publik | admin |
| `music` | publik | admin |

Role admin **selalu** dicek ulang di server (layout `/admin` dan setiap server action admin
memanggil `requireAdmin()`), bukan hanya disembunyikan di UI.

---

## 3. Aturan harga, pembayaran, masa aktif

### 3.1 Harga (dihitung di server)
```
subtotal  = days × template.price_per_day
diskon    = subtotal × package.discount_percent / 100      (custom: 0)
promo     = sesuai promo_codes (setelah diskon paket), tidak melebihi sisa
total     = subtotal − diskon − promo   (dibulatkan ke rupiah, minimal Rp1.000 / sesuai batas Midtrans)
```
Browser hanya mengirim `template_id`, `package_id` atau `custom_days`, dan `promo_code`.
Nominal dari browser tidak pernah dipercaya.

### 3.2 Alur pembayaran & hak akses
1. User klik **Gunakan Template** → login jika belum.
2. Halaman `/beli/[template]`: pilih paket/custom, isi kode promo, **lihat aturan masa aktif**
   (wajib dicentang "Saya mengerti" sebelum tombol bayar aktif).
3. Server membuat `projects` (tanpa hak) + `orders` (pending) → minta Snap token → popup Snap.
4. Midtrans mengirim webhook ke `/api/midtrans/webhook`:
   - hitung `SHA512(order_id + status_code + gross_amount + ServerKey)` dan bandingkan dengan
     `signature_key` (perbandingan waktu-konstan);
   - cocokkan `gross_amount` dengan `orders.gross_amount` dan `order_id` ada di DB;
   - simpan ke `payment_notifications` (unique key menolak duplikat persis);
   - jika `settlement`, atau `capture` dengan `fraud_status = accept` → `apply_paid_order()`;
   - `expire` / `cancel` / `deny` → order ditandai sesuai, tanpa memberi hak;
   - selalu balas `200` untuk notifikasi valid yang sudah diproses (agar Midtrans berhenti retry).
5. `apply_paid_order()` untuk order **baru**: `pending_days += days`, `publish_deadline = paid_at + 30 hari`.
   Paket **Selamanya**: `is_lifetime = true` (tidak perlu hitung hari).
   Untuk **perpanjangan**:
   - belum pernah publish → `pending_days += days`;
   - masih aktif → `active_until += days`;
   - kedaluwarsa tapi masih dalam 30 hari penyimpanan → `active_until = now() + days`.
   - sudah dimulai otomatis karena lewat `publish_deadline` → diperlakukan seperti "masih aktif" / "kedaluwarsa" di atas.
   Lalu `purge_after = active_until + 30 hari`. Perpanjang ke Selamanya selalu diizinkan.
6. Halaman status pembayaran mem-*poll* DB (bukan hasil callback Snap di browser) sampai lunas,
   lalu tombol **Buka Editor** aktif.

### 3.3 Status projek (dihitung)
| Status | Kondisi |
|---|---|
| Menunggu pembayaran | belum ada order lunas |
| Draft | sudah lunas, belum pernah publish, `now() ≤ publish_deadline` |
| Aktif | `now() < active_until` dan tidak dinonaktifkan |
| Kedaluwarsa | `now() ≥ active_until`, data masih disimpan sampai `purge_after` |
| Nonaktif (admin) | `disabled_at` terisi |
| Aktif (otomatis) | lunas, tidak publish sampai `publish_deadline` → masa aktif tetap berjalan mulai `publish_deadline`; link menampilkan halaman "Segera hadir" Bukado sampai user publish |
| Selamanya | `is_lifetime = true` dan tidak dinonaktifkan |

Masa aktif mulai saat **publish pertama** (atau otomatis di `publish_deadline`, mana yang lebih dulu): `active_until = waktu_mulai + pending_days`,
lalu `pending_days = 0`. Publish ulang hanya memperbarui `published_data`, tidak menambah waktu.

### 3.4 Saat link dibuka (`/[slug]`)
Server component selalu query DB (tanpa cache statis): slug ada di `projects`? kalau tidak, ada di `project_slug_history`? → redirect 308 ke slug baru. Lalu: nonaktif? → kedaluwarsa?
- aktif → render template dari `published_data` + catat kunjungan;
- kedaluwarsa / nonaktif → halaman **"Masa aktif telah berakhir"** berbranding Bukado
  (pemilik yang login melihat tombol Perpanjang);
- tidak ada → 404 Bukado.

---

## 4. Sistem template

Setiap template = folder sendiri berisi komponen React + skema field + data contoh.
Editor membaca skema dan **membuat form otomatis**; menambah template baru cukup menambah folder
dan satu baris di registry, tanpa mengubah editor.

```ts
// src/templates/types.ts (rancangan, bukan kode final)
type Field =
  | { type: "text"; key: string; label: string; max?: number; placeholder?: string }
  | { type: "textarea"; key: string; label: string; max?: number }
  | { type: "date" | "datetime" | "time"; key: string; label: string }
  | { type: "url"; key: string; label: string }
  | { type: "image"; key: string; label: string; aspect: number; maxMB?: number }
  | { type: "color"; key: string; label: string }
  | { type: "select"; key: string; label: string; options: { value: string; label: string }[] }
  | { type: "list"; key: string; label: string; min?: number; max?: number; item: Field[] };

type Section = {
  id: string;            // "pembuka", "mempelai", "acara", "galeri", ...
  label: string;
  toggleable: boolean;   // bisa disembunyikan user
  fields: Field[];
};

type TemplateDefinition<T> = {
  key: string;                         // = templates.component_key
  schema: { sections: Section[] };
  theme: { palettes: Palette[]; fonts: FontChoice[] }; // pilihan warna & font yang diizinkan
  music: boolean;                      // pakai music_tracks
  sample: T;                           // data demo
  Component: React.ComponentType<{ data: T; mode: "demo" | "preview" | "live" }>;
};
```
Data editor divalidasi dengan Zod yang **diturunkan dari skema** yang sama, di klien dan di server
(saat autosave dan publish).

### Tiga template contoh (orisinal)
| Template | Kategori | Isi bagian |
|---|---|---|
| **Janji Senja** | Undangan pernikahan | sampul "Buka Undangan", mempelai, kutipan, acara akad & resepsi, tombol peta, hitung mundur, galeri, cerita singkat, amplop digital (info rekening/teks) |
| **Tiup Lilin** | Ucapan ulang tahun | kue dengan lilin yang bisa "ditiup" (tap), konfeti, ucapan dengan efek ketik, galeri polaroid, linimasa kenangan, pesan penutup |
| **Kotak Rindu** | Hadiah digital | kado bisa dibuka, surat efek ketik, buket yang bisa dirangkai, galeri, kotak musik, pertanyaan manis ya/tidak, hitung mundur ke tanggal spesial |

Semua dengan ilustrasi/animasi buatan sendiri (SVG/CSS), mendukung `prefers-reduced-motion`.

---

## 5. Struktur folder

```
kadolink/
├─ bukado.config.ts            # nama, tagline, logo, warna, font, domain — SATU tempat
├─ .env.example                # nama variabel saja
├─ .env.local                  # secret (di .gitignore)
├─ docs/                       # rancangan, panduan deploy
├─ public/brand/               # logo.svg, favicon.svg, icon-192/512.png, og-image
├─ supabase/
│  ├─ migrations/              # 0001_init.sql, 0002_rls.sql, 0003_functions.sql, ...
│  └─ seed.sql                 # kategori, paket, 3 template, musik contoh, admin awal
├─ src/
│  ├─ app/
│  │  ├─ (marketing)/          # beranda, katalog, detail template, FAQ, syarat
│  │  ├─ (auth)/               # masuk, daftar, lupa-sandi, auth/callback
│  │  ├─ (app)/                # dashboard, beli, bayar, editor (perlu login)
│  │  ├─ admin/                # dashboard admin (cek role di server)
│  │  ├─ demo/[template]/      # demo template tanpa login
│  │  ├─ api/midtrans/webhook/ # route handler webhook
│  │  ├─ [slug]/               # halaman publik hadiah + halaman kedaluwarsa
│  │  ├─ layout.tsx, not-found.tsx, globals.css
│  ├─ components/
│  │  ├─ brand/                # Logo, GiftOpening (animasi kado terbuka)
│  │  ├─ ui/                   # Button, Input, Dialog, Badge, ...
│  │  ├─ catalog/              # kartu template, filter, pencarian
│  │  ├─ editor/               # SchemaForm, field renderer, ImageCropper, PreviewFrame
│  │  ├─ qr/                   # QrDesigner, bingkai bentuk, ekspor PNG/SVG
│  │  ├─ dashboard/, admin/
│  ├─ templates/
│  │  ├─ registry.ts           # component_key → TemplateDefinition
│  │  ├─ types.ts              # tipe skema
│  │  ├─ shared/               # potongan bersama (efek ketik, konfeti, pemutar musik)
│  │  ├─ janji-senja/          # index.tsx, schema.ts, sample.ts
│  │  ├─ tiup-lilin/
│  │  └─ kotak-rindu/
│  ├─ lib/
│  │  ├─ supabase/             # client.ts, server.ts, admin.ts (service role, server-only)
│  │  ├─ midtrans/             # snap.ts, signature.ts
│  │  ├─ pricing.ts            # perhitungan harga
│  │  ├─ entitlement.ts        # status & masa aktif
│  │  ├─ slug.ts               # validasi + daftar slug terlarang
│  │  ├─ auth.ts               # requireUser(), requireAdmin()
│  │  └─ format.ts             # Rupiah, tanggal WIB
│  └─ proxy.ts                 # penyegar sesi Supabase (Next 16: dulu middleware.ts)
└─ tests/
   ├─ unit/                    # Vitest
   └─ e2e/                     # Playwright
```

`bukado.config.ts` (rancangan):
```ts
export const brand = {
  name: "Bukado",
  tagline: "Scan, buka, senyum.",
  domain: "kadolink.vercel.app",  // sementara di Vercel; ganti saat punya domain sendiri
  logo: "/brand/logo.svg",
  favicon: "/brand/favicon.svg",
  colors: { /* dari opsi palet yang dipilih */ },
  fonts: { heading: "...", body: "..." },
} as const;
```

---

## 6. Daftar halaman / route

### Publik (tanpa login)
| Route | Isi |
|---|---|
| `/` | beranda: hero, cara kerja 3 langkah, template unggulan, harga, FAQ |
| `/katalog` | semua template; filter kategori `?kategori=`, pencarian `?q=` |
| `/template/[slug]` | detail template, harga paket, tombol **Lihat Demo** & **Gunakan Template** |
| `/demo/[slug]` | demo penuh dengan data contoh + pita "Demo Bukado" |
| `/masuk`, `/daftar`, `/lupa-sandi`, `/atur-sandi` | auth email; tombol Google |
| `/auth/callback` | callback OAuth / konfirmasi email |
| `/bantuan` | FAQ + aturan masa aktif |
| `/syarat`, `/privasi` | halaman legal |
| `/[slug]` | **link hadiah publik**: animasi kado → konten; atau halaman "Masa aktif telah berakhir" |

### User (wajib login)
| Route | Isi |
|---|---|
| `/beli/[template]` | pilih paket 7/30/365 hari atau custom, promo, ringkasan harga, aturan masa aktif |
| `/bayar/[orderCode]` | popup Snap + status pembayaran (poll DB) |
| `/dashboard` | daftar projek: status, sisa masa aktif, pengunjung, aksi |
| `/dashboard/projek/[id]` | detail: link, statistik kunjungan, tombol perpanjang, ganti slug (berlaku saat Publish; slug lama dialihkan) |
| `/dashboard/projek/[id]/qr` | desain QR + unduh PNG/SVG |
| `/dashboard/projek/[id]/perpanjang` | pilih durasi perpanjangan → bayar |
| `/dashboard/pembayaran` | riwayat pembayaran |
| `/dashboard/akun` | profil |
| `/editor/[projectId]` | editor: form per bagian + preview langsung, autosave, Preview, Publish |

### Admin (`role = admin`, dicek di server)
| Route | Isi |
|---|---|
| `/admin` | ringkasan: pendapatan, transaksi, user baru, link aktif, link segera habis, grafik |
| `/admin/transaksi` | semua order + filter status/tanggal |
| `/admin/link` | semua link: pemilik, template, status, tanggal berakhir; aksi nonaktifkan / aktifkan / perpanjang manual |
| `/admin/template`, `/admin/template/[id]` | tampil/sembunyi, harga per hari, thumbnail; statistik pengguna per template & terlaris |
| `/admin/kategori` | CRUD kategori |
| `/admin/paket` | durasi, diskon, aktif; batas hari custom |
| `/admin/promo` | CRUD kode promo, pemakaian |
| `/admin/pengguna` | daftar user, jumlah projek |

### API / server
| Route | Isi |
|---|---|
| `POST /api/midtrans/webhook` | notifikasi Midtrans (satu-satunya jalur status lunas) |
| Server Actions | buat order, autosave, upload metadata, publish, aksi admin |

Slug terlarang (tidak boleh dipakai user): `admin, api, auth, bantuan, bayar, beli, dashboard,
daftar, demo, editor, katalog, masuk, privasi, syarat, template, _next, ...` + slug kasar/promosi.
Aturan slug: 3–40 karakter, huruf kecil, angka, tanda `-`.

---

## 7. Opsi branding (pilih satu)

Pratinjau visual: `docs/branding-preview.html` (perbandingan opsi) dan `docs/desain-beranda.html` (mockup beranda final, Opsi B).

### Opsi A — "Pita Jeruk" (hangat, ceria) — tidak dipakai
| Peran | Warna | Pemakaian |
|---|---|---|
| Primary | `#FF7A59` coral | tombol utama (teks ink, kontras 6.2:1) |
| Primary gelap | `#C4382A` | teks link / tombol teks putih (5.3:1) |
| Accent | `#FFC94D` kuning mentega | pita, sorotan, badge |
| Support | `#0F8A6E` hijau mint tua | status aktif, ikon |
| Background | `#FFF8F0` krem | latar halaman |
| Ink | `#2B1B3D` | teks utama (15:1 di krem) |

Font: **Fredoka** (judul, bulat & ramah) + **Plus Jakarta Sans** (isi; font buatan desainer Indonesia,
dukungan Latin lengkap).

### Opsi B — "Lavender Kado" (modern, manis) — ✅ DIPILIH
| Peran | Warna | Pemakaian |
|---|---|---|
| Primary | `#6D3FD6` ungu | tombol utama (teks putih, 6.3:1) |
| Accent | `#FF5FA2` pink | pita, sorotan (teks ink, 6.0:1) |
| Support | `#FFB547` kuning matahari | badge, bintang |
| Background | `#FBF7FF` lavender pucat | latar halaman |
| Ink | `#1E1833` | teks utama (16:1) |

Font: **Bricolage Grotesque** (judul, modern berkarakter) + **DM Sans** (isi).

Semua font dari Google Fonts, dimuat lewat `next/font` (self-host otomatis, tanpa layout shift).

### 7.1 Arah desain visual (disetujui user, 25 Des 2026)

Referensi: halaman event bergaya ilustrasi flat (objek besar seperti monitor/keyboard di atas latar warna solid,
huruf judul tebal dengan bayangan, kartu menu miring, pemisah bergelombang, bagian gelap berpola doodle,
lingkaran berilustrasi). Diterjemahkan ke Bukado secara orisinal:

| Elemen | Penerapan di Bukado |
|---|---|
| Latar | ungu `#6D3FD6` solid + pola titik halus; bagian gelap `#3B2397` dengan pola doodle hati/bintang/kado |
| Hero | tablet besar berisi judul "Scan, buka, senyum!" + tab logo pink; properti: kado besar (tutup terbuka saat scroll), HP memindai QR, amplop, pita melengkung |
| Judul | Bricolage Grotesque 800, rapat, bayangan solid ke bawah (`text-shadow: 0 5px 0`) |
| Kartu | putih, sudut 22px, sedikit miring bergantian, bayangan solid lavender; kartu bonus berwarna krem |
| Tombol | pil dengan "bayangan 3D" solid (`box-shadow: 0 5px 0`), naik saat hover |
| Pemisah | gelombang SVG antar bagian |
| Ilustrasi | SVG flat dengan garis ink `#1E1833` tebal (4–7px), warna palet saja |
| Animasi scroll | reveal (naik/pop/jatuh/kartu berputar), parallax properti hero, tutup kado terbuka + hati keluar, pita tergambar, angka menghitung, progress bar atas, nav jadi solid saat scroll |
| Aksesibilitas | semua animasi mati saat `prefers-reduced-motion`; konten tetap terlihat tanpa JS |

Tambahan token: `primary-600 #5A2FC0`, `primary-800 #3B2397`, `primary-900 #2A1873`,
`accent-600 #E8448A`, `sun-600 #F29A1F` (untuk bayangan solid). Implementasi animasi di app:
CSS + IntersectionObserver ringan (tanpa library berat); dipertimbangkan `motion` hanya jika perlu.

### Logo (berlaku untuk dua opsi)
Kotak kado tampak depan, sederhana, dengan pita silang dan simpul dua lengkung di atas.
Bentuk tebal & sedikit detail sehingga tetap terbaca di favicon 16×16. Versi: ikon saja,
ikon + wordmark "Bukado". Animasi pembuka: tutup kado terangkat + pita terurai (±1,2 detik),
tombol **Lewati**, otomatis dilewati jika `prefers-reduced-motion`, hanya tampil sekali per sesi
kunjungan.

---

## 8. Keputusan dari user (25 Des 2026)

| # | Topik | Keputusan |
|---|---|---|
| 1 | Supabase | Belum punya akun → panduan buat projek Supabase disiapkan di tahap 2 (`docs/panduan-supabase.md`) |
| 2 | Midtrans | User mengisi Server Key & Client Key Sandbox sendiri ke `.env.local` |
| 3 | Google OAuth | Perlu dipandu → `docs/panduan-google-oauth.md` di tahap 2 |
| 4 | Domain | Sementara Vercel (`*.vercel.app`); domain diganti cukup di `bukado.config.ts` + env |
| 5 | Harga | Diatur di dashboard admin: harga per hari & harga Selamanya per template, diskon per paket, diskon katalog (harga coret) per template, plus kode promo |
| 6 | Custom | User isi jumlah hari (min 1, tanpa batas atas) + paket **Selamanya** berharga tetap |
| 7 | Batas publish | Masa aktif mulai saat publish pertama; jika 30 hari setelah bayar belum publish, masa aktif mulai berjalan otomatis (hak tidak hangus) |
| 8 | Slug | Boleh diganti; berlaku saat klik Publish; slug lama dialihkan ke slug baru agar QR lama tetap jalan |
| 9 | RSVP / `?to=` | Tidak perlu |
| 10 | Deploy | Vercel + Supabase Cloud |
| – | Branding | Opsi B "Lavender Kado": Bricolage Grotesque + DM Sans, gaya ilustrasi flat seperti halaman event game (referensi dari user), dengan animasi scroll |

Aturan yang ditampilkan ke user sebelum bayar (draf teks):
> Masa aktif dihitung sejak kamu pertama kali klik **Publish**. Kalau dalam 30 hari setelah pembayaran kamu belum publish, masa aktif mulai berjalan otomatis. Setelah masa aktif habis, data disimpan 30 hari supaya bisa diperpanjang dengan link dan QR yang sama. Paket Selamanya tidak punya batas waktu.
