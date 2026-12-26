# Photobooth Ulang Tahun Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Template hadiah ulang tahun "Photobooth Ulang Tahun" (6 langkah: PIN → kaset → peta dunia → buku 3D → photobooth strip gabungan → surat) dengan unggahan strip dari penerima yang muncul di dashboard pengirim.

**Architecture:** Template baru di `src/templates/photobooth-ultah/` mengikuti pola template lain (spec/Component/styles/Thumbnail). Buku 3D memakai ulang `BookViewer` dari Buku Kenangan. Strip dirakit di kanvas browser; unggahan tamu lewat route handler yang memvalidasi akses projek, kuota, batas laju, lalu re-encode dengan sharp ke bucket privat `booth-strips`; pemilik melihat lewat signed URL di dashboard.

**Tech Stack:** Next.js 16.5 (App Router, cacheComponents), React 19, Supabase (Postgres RLS + Storage), sharp, Canvas 2D, getUserMedia, Three.js (via BookViewer yang ada), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-26-photobooth-ulang-tahun-design.md`

## Global Constraints

- RLS di semua tabel baru; anon/authenticated tidak punya izin tulis; tulis hanya lewat server (service role).
- Bucket `booth-strips` **privat**; pemilik membaca lewat signed URL (umur ≤ 10 menit).
- Unggah tamu hanya bila `projectAccess(p).state === "active"`, `published_data` ada, dan template = `photobooth-ultah`.
- Kuota 10 strip per projek (lebih → tolak 429 "Kuota strip kado ini sudah penuh."); batas laju 5 unggahan/menit per IP dan per projek; unggahan ≤ 6 MB; keluaran re-encode JPEG, sisi maks. 3600 px.
- Mode `demo`/`preview`: tidak ada unggahan; unduh tetap bisa.
- Slug `photobooth-ultah`, nama "Photobooth Ulang Tahun", kategori Hadiah Digital, Rp2.000/hari, Selamanya Rp199.000, `music: true`.
- Gaya vintage maroon: maroon `#7a1712`–`#8e1b14`, kuning krayon `#f2b233`, krem `#f4ead8`, tinta `#1a1414`; font dari `src/templates/fonts.ts`. Tidak ada aset berhak cipta (lagu, foto, karya seni referensi); musik demo orisinal (generator di scratchpad, pola `public/audio/demo/*.mp3`).
- Ikuti React 19 lint rules (tanpa setState di effect, tanpa mutasi nilai memo) — lihat perbaikan di Buku Kenangan.
- Tidak commit kecuali pemilik meminta (aturan projek); langkah "Commit" di bawah = checkpoint lokal, lewati bila belum diminta.

## Review Focus

1. Kamera ditolak / tidak ada (desktop tanpa webcam, iOS in-app browser) → fallback pilih file tetap bisa menyelesaikan strip. Tes: `boothCapture` memilih mode `file` saat `getUserMedia` tidak ada/menolak (Task 6).
2. Pengirim belum mengisi foto pengirim 1/2 → strip tetap terakit dengan bingkai kosong bergaya (bukan crash/gambar rusak). Tes di `composeStrip` (Task 6).
3. Koordinat ditempel dengan format lain (spasi, link `@lat,lng,zoom`, `?q=lat,lng`, koma desimal salah) → diterima bila jelas, ditolak dengan pesan bila tidak. Tes `parseCoords` (Task 1).
4. Kado kedaluwarsa/dinonaktifkan atau slug template lain → unggahan ditolak 403/404, bukan tersimpan. Tes endpoint (Task 3).
5. Penerima menekan "Kirim" dua kali / jaringan putus → tidak membuat strip ganda tanpa batas; pesan gagal + unduh tetap ada. Tes: tombol terkunci selama kirim + kuota (Task 3, Task 6).

---

### Task 1: Tipe field `coords`

**Files:**
- Create: `src/lib/coords.ts`
- Modify: `src/templates/types.ts` (tambah `CoordsField`), `src/templates/validate.ts` (case `coords`), `src/templates/editor-model.ts` (`emptyScalar`), `src/components/editor/fields.tsx` (input + bantuan)
- Test: `tests/unit/coords.test.ts`

**Interfaces:**
- Produces: `parseCoords(input: string): { lat: number; lng: number } | null`; `formatCoords(c: {lat:number;lng:number}): string` → `"-6.2088,106.8456"` (maks. 5 desimal); tipe `CoordsField = FieldBase & { type: "coords" }`. Nilai tersimpan di data = string hasil `formatCoords`.

- [ ] **Step 1: Tes gagal** — `tests/unit/coords.test.ts`:
  - `parseCoords("-6.2088, 106.8456")` → `{lat:-6.2088,lng:106.8456}`
  - `parseCoords("https://www.google.com/maps/@-8.65,115.2167,14z")` → `{lat:-8.65,lng:115.2167}`
  - `parseCoords("https://maps.google.com/?q=48.8584,2.2945")` → `{lat:48.8584,lng:2.2945}`
  - `parseCoords("91, 10")`, `parseCoords("10, 181")`, `parseCoords("Bandung")`, `parseCoords("")` → `null`
  - `formatCoords({lat:-6.208812,lng:106.845599})` → `"-6.20881,106.8456"`
  - `validateTemplateData` menolak field `coords` berisi `"abc"` dengan pesan "Koordinat tidak valid" dan menerima `"-6.2,106.8"`.
- [ ] **Step 2:** `npx vitest run tests/unit/coords.test.ts` → FAIL.
- [ ] **Step 3:** Implementasi `parseCoords`/`formatCoords`; regex dua angka desimal bertanda dipisah koma (opsional spasi), juga pola `@lat,lng` dan `q=lat,lng`; validasi rentang. Validator `coords`: kosong boleh bila tidak `required`; simpan nilai ternormalisasi. Field editor: input teks + bantuan "Di Google Maps, klik kanan lokasi → klik angka koordinat untuk menyalin. Bisa juga tempel link Google Maps."
- [ ] **Step 4:** tes lulus + `npx vitest run tests/unit/templates.test.ts` tetap lulus.
- [ ] **Step 5:** checkpoint.

### Task 2: Migrasi DB + storage `booth_strips`

**Files:**
- Create: `supabase/migrations/20261226000011_photobooth.sql`
- Modify: `src/lib/supabase/database.types.ts` (tabel `booth_strips`)

**Interfaces:**
- Produces: tabel `public.booth_strips(id uuid pk default gen_random_uuid(), project_id uuid not null references projects(id) on delete cascade, path text unique not null check (path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'), bytes int >0, width int >0, height int >0, created_at timestamptz default now())`, index `(project_id, created_at desc)`; bucket `booth-strips` (public=false, 6291456, `{image/jpeg}`); baris template `photobooth-ultah` (kategori hadiah, 2000/hari, lifetime 199000, sort 6, is_visible true).

- [ ] **Step 1:** Tulis migrasi: tabel; `revoke all ... from anon, authenticated`; `grant select to authenticated`; `grant all to service_role`; RLS aktif; policy SELECT `exists (select 1 from projects p where p.id = project_id and (p.user_id = (select auth.uid()) or (select public.is_admin())))`; insert bucket (`on conflict do update`); insert baris template `on conflict (slug) do nothing`.
- [ ] **Step 2:** Pemilik menjalankan migrasi di Supabase SQL Editor (seperti migrasi 010). Verifikasi dengan skrip node (service role): `select` dari `booth_strips` OK; `storage.getBucket('booth-strips')` → `public:false`; klien anon `select` → 0 baris / error izin.
- [ ] **Step 3:** Perbarui `database.types.ts`; `npx tsc --noEmit` lulus.
- [ ] **Step 4:** checkpoint.

### Task 3: Endpoint unggah tamu + akses pemilik

**Files:**
- Create: `src/lib/booth/server.ts`, `src/app/api/booth/[slug]/route.ts`, `src/lib/rate-limit.ts`
- Test: `tests/unit/booth-upload.test.ts`

**Interfaces:**
- Consumes: `projectAccess` (`src/lib/projects/access.ts`), `createAdminClient`, sharp (pola `src/app/api/projects/[projectId]/images/route.ts`).
- Produces:
  - `POST /api/booth/[slug]` multipart field `strip` → `201 {ok:true}` | `400/403/404/413/429 {error}`.
  - `BOOTH_BUCKET = "booth-strips"`, `MAX_STRIPS = 10`, `MAX_STRIP_BYTES = 6 * 1024 * 1024`.
  - `hitRateLimit(key: string, max: number, windowMs: number): boolean` (in-memory, true = ditolak).
  - `listBoothStrips(projectId: string): Promise<{ id: string; url: string; createdAt: string }[]>` — dipanggil hanya setelah kepemilikan diverifikasi; `url` = signed URL 600 detik.
  - `deleteBoothStrip(projectId: string, stripId: string): Promise<void>` (hapus objek + baris).

- [ ] **Step 1: Tes gagal** (mock Supabase admin + sharp seperti tes lain):
  - slug tidak ada → 404; projek `expired`/`disabled` → 403; template bukan `photobooth-ultah` → 404; belum publish → 403.
  - file > 6 MB → 413; bukan gambar (sharp gagal decode) → 400.
  - sudah 10 strip → 429 "Kuota strip kado ini sudah penuh."
  - 6 unggahan berturut dari IP sama dalam 1 menit → yang ke-6 429.
  - sukses → `storage.upload` dipanggil dengan path `${projectId}/<uuid>.jpg`, `contentType: "image/jpeg"`, dan baris `booth_strips` disisipkan; respons 201.
- [ ] **Step 2:** `npx vitest run tests/unit/booth-upload.test.ts` → FAIL.
- [ ] **Step 3:** Implementasi route: validasi slug (`validateSlug`), baca projek kolom minimal, cek akses/template/publish, batas laju (kunci `ip:` dari `x-forwarded-for` pertama dan `proj:`), hitung kuota, cek `content-length`, sharp `limitInputPixels`, `rotate()`, `resize({width:3600,height:3600,fit:"inside",withoutEnlargement:true})`, `.jpeg({quality:85})`, unggah, sisipkan baris; hapus objek bila sisip gagal. Tambahkan `/api/booth` ke pengecualian `matcher` di `src/proxy.ts` bila proxy mengganggu POST tamu (cek dulu).
- [ ] **Step 4:** tes lulus.
- [ ] **Step 5:** checkpoint.

### Task 4: Kartu "Strip photobooth" di dashboard

**Files:**
- Modify: `src/app/(app)/dashboard/projek/[projectId]/page.tsx`, `src/app/(app)/dashboard/projek/[projectId]/actions.ts`
- Create: `src/components/dashboard/BoothStrips.tsx`

**Interfaces:**
- Consumes: `listBoothStrips`, `deleteBoothStrip` (Task 3).
- Produces: server action `removeBoothStrip(projectId: string, stripId: string): Promise<{ok:boolean; error?:string}>` (cek pemilik via `requireUser` + kepemilikan projek).

- [ ] **Step 1:** Kartu tampil hanya untuk template `photobooth-ultah`: grid gambar mini (signed URL), waktu kirim (WIB, `formatDateWib`), tombol **Unduh** (`<a download>` ke signed URL) dan **Hapus** (konfirmasi). Kosong → "Belum ada strip. Strip muncul setelah {penerima} berfoto."
- [ ] **Step 2:** Uji browser setelah Task 6 (lihat Task 8).
- [ ] **Step 3:** `npx tsc --noEmit && npx eslint src` lulus; checkpoint.

### Task 5: Spec template + kerangka komponen + peta dunia

**Files:**
- Create: `src/templates/photobooth-ultah/{spec.ts,Component.tsx,styles.ts,Thumbnail.tsx,PinLock.tsx,Cassette.tsx,WorldMap.tsx,Letter.tsx,worldLand.ts}`
- Modify: `src/templates/registry.ts`, `src/templates/types.ts` (`TemplateProps.giftSlug?: string`), `src/app/[slug]/page.tsx` (kirim `giftSlug={v.slug}`), `tests/unit/templates.test.ts` (tambah spec)

**Interfaces:**
- Consumes: `CoordsField` (Task 1); `BookViewer` + `Ink` dari `src/templates/buku-kenangan/` (props: title, sub, to, from, opening, closing, pages, ink, fontVars); `MusicButton`/`SpotifyDock` dari `src/templates/shared/parts.tsx`.
- Produces: `photoboothUltahSpec: TemplateDefinition` (key `photobooth-ultah`); section id & field key yang dipakai Task 6: `photobooth.judul`, `photobooth.tanggal`, `photobooth.foto1`, `photobooth.foto2` (image, aspect 3/4); `pembuka.untuk`, `pembuka.dari`, `pembuka.pin`, `pembuka.petunjuk`; `kaset.label`, `kaset.judul`, `kaset.penyanyi`; `peta.judul`, `peta.titik[]` {nama, koordinat(coords), waktu, cerita, gambar(4/5)} 1–8; `buku.sampul, subjudul, pembuka, halaman[] {gambar,keterangan,tanggal} 1–12, penutup`; `surat.isi` (textarea max 2000), `surat.ttd`.
  `project(lat:number,lng:number): {x:number;y:number}` di `WorldMap.tsx` (equirectangular ke viewBox 1000×500).

- [ ] **Step 1: Tes gagal** — tambahkan `photoboothUltahSpec` ke `specs` di `tests/unit/templates.test.ts` (tes umum: sample valid, key unik) + tes `project(0,0)` → `{x:500,y:250}`, `project(90,-180)` → `{x:0,y:0}`; PIN sample tervalidasi pola `^\d{4,6}$` (validator `text` + `pattern`, atau cek khusus di spec — pilih yang ada di `validate.ts`).
- [ ] **Step 2:** tes FAIL.
- [ ] **Step 3:** Implementasi: spec + sample (penerima "Nadia", pengirim "Dimas", 5 titik dunia nyata, 6 halaman, `spotify: null`); `worldLand.ts` = path SVG daratan dunia Natural Earth 110m (domain publik) disederhanakan (< 60 KB); `Component` dengan state langkah `pin|kaset|peta|buku|booth|surat` (preview mulai `peta` + pemilih langkah); `PinLock` (keypad, getar saat salah, gesture membuka musik); `Cassette` (animasi masuk, label tulisan tangan); `WorldMap` (pin, rute putus-putus berurutan, polaroid melayang, kartu, tur 2600 ms — pola `MemoryMap`); buku = `BookViewer` dengan `ink` maroon; `Letter` (kertas kotak-kotak). `styles.ts` prefiks `.pb-*`, gaya global §6 spec. `Thumbnail` SVG. Registrasi di `registry.ts`. `musicUrl` default `/audio/demo/photobooth-ultah.mp3` lewat `getDemoMusic` (sudah generik).
- [ ] **Step 4:** tes lulus; `npx tsc --noEmit`, `npx eslint src/templates` lulus.
- [ ] **Step 5:** checkpoint.

### Task 6: Photobooth (kamera, filter, coretan, strip, unduh, kirim)

**Files:**
- Create: `src/templates/photobooth-ultah/booth/{Booth.tsx,camera.ts,filters.ts,compose.ts,SketchLayer.tsx,shutter.ts}`
- Test: `tests/unit/booth-compose.test.ts`

**Interfaces:**
- Consumes: data `photobooth.*` (Task 5), `giftSlug` + `mode` dari `TemplateProps`, `POST /api/booth/[slug]` (Task 3).
- Produces:
  - `type FilterId = "maroon" | "halftone" | "sepia" | "asli"`; `applyFilter(img: ImageData, id: FilterId): ImageData` (murni, bisa dites di Node dengan ImageData buatan).
  - `startCamera(video: HTMLVideoElement): Promise<{ mode: "camera"; stop(): void } | { mode: "file" }>` — `mode:"file"` bila `navigator.mediaDevices?.getUserMedia` tidak ada atau menolak.
  - `composeStrip(opts: { sender: (CanvasImageSource | null)[]; receiver: CanvasImageSource[]; title: string; date: string; sketch?: HTMLCanvasElement; fonts: { hand: string } }): HTMLCanvasElement` — 1200×3600, urutan frame pengirim1, penerima1, pengirim2, penerima2; frame null → bingkai kosong bertekstur.
  - `stripToBlob(c: HTMLCanvasElement): Promise<Blob>` (JPEG 0.85).

- [ ] **Step 1: Tes gagal** — `tests/unit/booth-compose.test.ts`:
  - `applyFilter` "asli" mengembalikan piksel sama; "maroon" memetakan piksel hitam ke ±`#1a1414` dan putih ke ±`#f4ead8` (toleransi 8); "halftone" hanya menghasilkan nilai 2 tingkat terang pada luminans; tidak mengubah alpha.
  - `startCamera` dengan `navigator.mediaDevices` undefined → `{mode:"file"}`; dengan `getUserMedia` reject `NotAllowedError` → `{mode:"file"}`.
  - (jsdom tanpa canvas nyata) `composeStrip` dipanggil dengan `sender:[null,null]` tidak melempar — pakai mock `getContext` atau uji fungsi tata letak murni `stripLayout(1200,3600)` yang mengembalikan 4 kotak frame + area judul.
- [ ] **Step 2:** tes FAIL.
- [ ] **Step 3:** Implementasi `Booth`: tirai maroon → "Mulai foto" → kamera depan (pratinjau dicerminkan, hasil tidak dicerminkan) atau tombol pilih file → hitung mundur 3-2-1 + kilat + `shutter.ts` (WebAudio sintetis) × 2 frame, ulang per frame → pilih filter (pratinjau langsung) → `SketchLayer` (pointer events, warna `#f2b233`/putih/hitam/`#c8281e`, 2 ketebalan, undo, hapus) → "Selesai" → `composeStrip` → **Unduh** (`<a download="strip-photobooth.jpg">` dari object URL) dan **Kirim ke {dari}** (hanya `mode==="live"` dan `giftSlug` ada; tombol terkunci selama kirim; sukses → pesan "Terkirim! {dari} bisa melihatnya."; gagal → pesan error dari server, unduh tetap tersedia). Demo/preview: tombol kirim diganti teks "Di kado asli, strip ini terkirim ke {dari}." Hentikan kamera saat keluar langkah (`stop()` di cleanup).
- [ ] **Step 4:** tes lulus; `npx tsc --noEmit`, `npx eslint src/templates/photobooth-ultah`.
- [ ] **Step 5:** checkpoint.

### Task 7: Kamera di editor untuk foto pengirim

**Files:**
- Modify: `src/components/editor/fields.tsx` (field image: tombol "Ambil dengan kamera" bila `field.camera === true`), `src/templates/types.ts` (`ImageField.camera?: boolean`), `src/templates/photobooth-ultah/spec.ts` (`camera: true` di foto1/foto2)
- Create: `src/components/editor/CameraCapture.tsx`

**Interfaces:**
- Consumes: `startCamera`, `applyFilter`, `FilterId` (Task 6); alur unggah gambar editor yang ada (`ImageCropper` → `POST /api/projects/[projectId]/images`).
- Produces: `<CameraCapture onCapture={(blob: Blob) => void} onClose={() => void} />` — hitung mundur, pilih filter, hasil (sudah difilter) diserahkan ke cropper yang sama.

- [ ] **Step 1:** Implementasi; tanpa kamera → tombol disembunyikan/menampilkan "Kamera tidak tersedia, pakai unggah foto."
- [ ] **Step 2:** `npx tsc --noEmit && npx eslint src/components/editor` lulus; uji browser di Task 8.
- [ ] **Step 3:** checkpoint.

### Task 8: Musik demo, thumbnail, verifikasi menyeluruh

**Files:**
- Create: `public/audio/demo/photobooth-ultah.mp3` (generator scratchpad `gen_music.py`, nuansa vintage/lo-fi, 70–90 dtk, 96k mono, orisinal)
- Modify: `src/templates/photobooth-ultah/Thumbnail.tsx` (final)

- [ ] **Step 1:** Generate MP3 orisinal; cek ukuran < 1,2 MB.
- [ ] **Step 2:** `npx vitest run` (semua lulus), `npx tsc --noEmit`, `npx eslint .`, `npx next build` — semua bersih.
- [ ] **Step 3:** Uji browser (dev atau prod build, port selain 3000 bila 3000 milik pemilik):
  - `/demo/photobooth-ultah` 375×812 dan 1280×800: PIN salah bergetar, benar → kaset + musik; peta (pin, polaroid, tur); buku 3D & datar; booth dengan fallback file (pane tanpa kamera) → filter → coretan → strip → unduh; tombol kirim tidak ada di demo; surat.
  - Editor akun uji: isi koordinat (link Google Maps & angka), foto pengirim; pratinjau mulai dari peta.
  - Kado `live` akun uji: kirim strip → 201 → muncul di kartu dashboard, Unduh & Hapus jalan; klien anon tidak bisa `select` `booth_strips` & URL objek publik 400/404.
- [ ] **Step 4:** Catat hasil di catatan bersama (`side-session-notes/.../kadolink-tahap1.md`); checkpoint.

---

## Self-review (dijalankan)

- Cakupan spec: alur 6 langkah (T5, T6), field & koordinat (T1, T5), kamera editor (T7), strip/filter/coretan/unduh/kirim (T6), tabel+bucket+RLS (T2), endpoint+kuota+laju (T3), dashboard (T4), gaya & aset orisinal (Global, T5, T8), kriteria selesai (T8). Notifikasi email = non-goal, tidak ada task (sengaja).
- Konsistensi nama: `booth-strips`/`BOOTH_BUCKET`, `photobooth-ultah`, `giftSlug`, `FilterId`, `composeStrip`, `startCamera` dipakai sama di semua task.
