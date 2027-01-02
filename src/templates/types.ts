import type { ComponentType } from "react";

/*
 * Sistem template Bukado.
 * Setiap template = komponen React + skema field. Editor (tahap 5) membuat
 * form otomatis dari skema ini, jadi menambah template baru TIDAK mengubah editor.
 */

type FieldBase = {
  /** Kunci data, unik di dalam satu bagian. */
  key: string;
  label: string;
  /** Teks bantuan di bawah input editor. */
  help?: string;
  /** Wajib diisi (default: false). */
  required?: boolean;
};

export type TextField = FieldBase & {
  type: "text";
  max?: number;
  placeholder?: string;
  /** Regex (tanpa garis miring) yang harus cocok bila diisi, mis. "^\d{4,6}$". */
  pattern?: string;
  /** Pesan bila `pattern` tidak cocok. */
  patternMessage?: string;
  inputMode?: "numeric" | "text";
};
export type TextareaField = FieldBase & { type: "textarea"; max?: number; rows?: number; placeholder?: string };
export type DateField = FieldBase & { type: "date" };
export type DateTimeField = FieldBase & { type: "datetime" };
export type TimeField = FieldBase & { type: "time" };
export type UrlField = FieldBase & { type: "url"; placeholder?: string };
/** Gambar: disimpan sebagai URL publik (Supabase Storage). `aspect` = lebar/tinggi untuk crop. */
export type ImageField = FieldBase & {
  type: "image";
  aspect: number;
  maxMB?: number;
  /** Tampilkan tombol "Ambil dengan kamera" di editor. */
  camera?: boolean;
  /** Isi dengan menggambar (mis. tanda tangan) di editor, bukan mengunggah foto. */
  draw?: boolean;
};
/** Rekaman suara: direkam atau diunggah di editor, disimpan sebagai URL publik (WAV mono). */
export type AudioField = FieldBase & { type: "audio" };
export type ColorField = FieldBase & { type: "color" };
/** Koordinat lokasi; disimpan sebagai "lat,lng" (lihat src/lib/coords.ts). */
export type CoordsField = FieldBase & { type: "coords" };
export type SelectField = FieldBase & { type: "select"; options: { value: string; label: string }[] };
export type ListField = FieldBase & {
  type: "list";
  /** Label satu item, mis. "Acara". */
  itemLabel: string;
  min?: number;
  max: number;
  item: ScalarField[];
  /** Kunci field item yang nilainya tidak boleh sama antar-item (nilai kosong diabaikan). */
  unique?: string;
};

export type ScalarField =
  | TextField
  | TextareaField
  | DateField
  | DateTimeField
  | TimeField
  | UrlField
  | ImageField
  | AudioField
  | ColorField
  | SelectField
  | CoordsField;

export type Field = ScalarField | ListField;

export type Section = {
  /** Id bagian, mis. "sampul", "acara". Unik di satu template. */
  id: string;
  label: string;
  description?: string;
  /** Bisa disembunyikan oleh user. Bagian wajib (mis. sampul) = false. */
  toggleable: boolean;
  fields: Field[];
};

/** Pilihan warna yang disediakan template (user memilih, bukan bebas). */
export type Palette = {
  id: string;
  label: string;
  colors: {
    bg: string;
    surface: string;
    primary: string;
    accent: string;
    text: string;
    muted: string;
  };
};

/** Pilihan font (kunci dari src/templates/fonts.ts). */
export type FontChoice = {
  id: string;
  label: string;
  heading: TemplateFontKey;
  body: TemplateFontKey;
};

export type TemplateFontKey = "playfair" | "greatVibes" | "fredoka" | "caveat" | "nunito" | "lora" | "outfit";

/** Nilai satu bagian: `visible` + nilai tiap field. */
export type SectionValue = { visible: boolean } & Record<string, unknown>;

/** Bentuk data yang disimpan di projects.draft_data / published_data. */
export type TemplateData = {
  theme: {
    palette: string;
    font: string;
    /** id dari music_tracks (tahap 5); null = tanpa musik. */
    music: string | null;
    /** ID lagu Spotify (22 karakter) untuk player embed; null = tidak dipakai. */
    spotify?: string | null;
  };
  sections: Record<string, SectionValue>;
};

export type RenderMode = "demo" | "preview" | "live";

export type TemplateProps = {
  data: TemplateData;
  mode: RenderMode;
  /** URL file musik yang sudah di-resolve dari theme.music (opsional). */
  musicUrl?: string | null;
  /** Slug kado (hanya mode "live"), untuk fitur yang mengirim data balik, mis. strip photobooth. */
  giftSlug?: string;
};

export type TemplateDefinition = {
  /** = templates.component_key di database. */
  key: string;
  name: string;
  schema: { sections: Section[] };
  theme: { palettes: Palette[]; fonts: FontChoice[] };
  /** Template mendukung musik latar. */
  music: boolean;
  /** Data contoh untuk demo & nilai awal editor. */
  sample: TemplateData;
  Component: ComponentType<TemplateProps>;
  /** Thumbnail bawaan (dipakai bila admin belum mengunggah gambar). */
  Thumbnail: ComponentType<{ className?: string }>;
};
