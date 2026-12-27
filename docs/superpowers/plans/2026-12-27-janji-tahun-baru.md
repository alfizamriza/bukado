# Janji Tahun Baru — rencana implementasi

**Spec:** `docs/superpowers/specs/2026-12-27-janji-tahun-baru-design.md`
**Eksekusi:** inline (pola photobooth-ultah).

## Global constraints
- Next 16 + React 19, Supabase RLS di semua tabel, tulis tamu hanya lewat route server (service role).
- Sumber ThreeUI disalin apa adanya; ubahan hanya di batas host, dicatat di kepala file.
- Harga: Rp1.500/hari, Selamanya Rp149.000 (proporsional dengan photobooth 2.000/199.000; bisa diubah admin).

## T1 — Sumber ThreeUI + versi three
- `npm i three128@npm:three@0.128.0 three149@npm:three@0.149.0`.
- Salin ke `src/templates/janji-tahun-baru/threeui/`: `warp-field/*`, `temple-night/*`, `threeui.css`.
  Temple: impor `"three"` → `"three149"`; varian lain (yosemite/presidio/lake-louise) dibuang dari host karena tidak ada di bundel.
- Star Portal: `imaginie-starfield.html` → modul string `starfieldSource.ts` (pengganti `?raw`); host ramping `StarPortal.tsx` berisi `buildFocusedDocument` + `NeuformIsolatedEffect` untuk definisi `starfield` saja.
- Shelf: `public/janji-tahun-baru/shelf.html` + three 0.165 lokal di `public/janji-tahun-baru/vendor/`.
- Tes: `tests/unit/janji-threeui.test.ts` — hash SHA-256 file salinan yang tidak diubah sama dengan brief.

## T2 — Editor
- `ImageField.draw?: boolean` → tombol "Gambar tanda tangan" (pad kanvas → PNG → unggah lewat route gambar yang ada).
- `ListField.unique?: string` → validasi: nilai item[key] tidak boleh dobel (`validate.ts`).
- Tes: `editor.test.ts` — list dengan bulan dobel ditolak, unik diterima.

## T3 — Spec template
- `src/templates/janji-tahun-baru/spec.ts` (bagian: pembuka, surat, moment, buku, penutup), `Thumbnail.tsx`, registry.
- Tes: `janji-tahun-baru.test.ts` — sample valid; bulan dobel ditolak; maks. 12 bulan.

## T4 — Server
- Migrasi `20261227000012_janji_tahun_baru.sql`: tabel `janji_responses` (RLS pemilik/admin SELECT), bucket privat `janji-signatures`, baris template.
- `src/lib/janji/server.ts`: konstanta, `listJanjiResponses`, `deleteJanjiResponse`, `parseWish`.
- `POST /api/janji/[slug]`: multipart `kind=signature` + file, atau `kind=wish` + text. Urutan cek = booth.
- Dashboard: kartu `JanjiResponses` + action `removeJanjiResponse`.
- Tes: `janji-upload.test.ts` — 404 template lain, 403 tidak aktif, 403 origin, kuota, non-gambar 400, harapan kosong/terlalu panjang 400, sukses 201 (PNG ke bucket privat).

## T5 — Komponen (8 langkah)
`Component.tsx` + `Opening.tsx` (warp + `Fireworks` kanvas + judul), `LetterSign.tsx` (`SignaturePad`), `TempleStage.tsx` (temple + kembang api di belakang gedung lewat hook `onSceneReady`, pop-up kaca), `ShelfStage.tsx` (iframe + postMessage data bulan), `PortalStage.tsx` (Star Portal + form harapan), `Closing.tsx`, `styles.ts`.

## T6 — Verifikasi
tsc, eslint, vitest, `next build`; browser 375×812 + desktop: semua langkah, demo tanpa unggah, preview pemilih langkah.
