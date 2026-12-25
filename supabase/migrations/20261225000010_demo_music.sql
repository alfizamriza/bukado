-- =====================================================================
-- Bukado — musik demo per template, diatur admin.
--   demo_music_id : lagu dari pustaka (music_tracks), atau
--   demo_spotify  : ID lagu Spotify (22 karakter) untuk player embed.
-- Keduanya kosong → demo memakai musik bawaan di public/audio/demo/.
-- Aman dijalankan ulang.
-- =====================================================================
alter table public.templates
  add column if not exists demo_music_id uuid references public.music_tracks(id) on delete set null,
  add column if not exists demo_spotify text;

alter table public.templates drop constraint if exists templates_demo_spotify_format;
alter table public.templates add constraint templates_demo_spotify_format
  check (demo_spotify is null or demo_spotify ~ '^[A-Za-z0-9]{22}$');

alter table public.templates drop constraint if exists templates_demo_music_one_source;
alter table public.templates add constraint templates_demo_music_one_source
  check (demo_music_id is null or demo_spotify is null);
