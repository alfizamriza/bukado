import type { TemplateDefinition } from "../types";

type Spec = Omit<TemplateDefinition, "Component" | "Thumbnail">;

export const kotakRinduSpec: Spec = {
  key: "kotak-rindu",
  name: "Kotak Rindu",
  music: true,
  theme: {
    palettes: [
      { id: "mawar", label: "Mawar", colors: { bg: "#FFF1F3", surface: "#FFFFFF", primary: "#B8325A", accent: "#F5A3B7", text: "#3D1724", muted: "#8A6170" } },
      { id: "lavender", label: "Lavender", colors: { bg: "#F5F0FF", surface: "#FFFFFF", primary: "#6D3FD6", accent: "#FF8FBF", text: "#22183D", muted: "#6E6489" } },
      { id: "malam", label: "Malam", colors: { bg: "#1A1730", surface: "#272247", primary: "#FFB4C8", accent: "#FFD27A", text: "#F7F2FF", muted: "#B9B1D4" } },
    ],
    fonts: [
      { id: "manis", label: "Manis", heading: "playfair", body: "nunito" },
      { id: "santai", label: "Santai", heading: "caveat", body: "nunito" },
    ],
  },
  schema: {
    sections: [
      {
        id: "sampul",
        label: "Kado pembuka",
        description: "Penerima mengetuk kado untuk membukanya.",
        toggleable: false,
        fields: [
          { key: "untuk", type: "text", label: "Untuk", required: true, max: 40 },
          { key: "dari", type: "text", label: "Dari", max: 40 },
          { key: "ajakan", type: "text", label: "Tulisan di atas kado", max: 60, placeholder: "Ada sesuatu untukmu…" },
        ],
      },
      {
        id: "surat",
        label: "Surat",
        toggleable: true,
        fields: [
          { key: "pembuka", type: "text", label: "Sapaan", max: 60, placeholder: "Hai, sayang" },
          { key: "isi", type: "textarea", label: "Isi surat", required: true, max: 2000, rows: 8, help: "Ditampilkan dengan efek mengetik." },
          { key: "penutup", type: "text", label: "Salam penutup", max: 60 },
        ],
      },
      {
        id: "galeri",
        label: "Galeri",
        toggleable: true,
        fields: [
          {
            key: "foto",
            type: "list",
            label: "Foto",
            itemLabel: "Foto",
            max: 9,
            item: [
              { key: "gambar", type: "image", label: "Foto", aspect: 4 / 5 },
              { key: "keterangan", type: "text", label: "Keterangan", max: 60 },
            ],
          },
        ],
      },
      {
        id: "buket",
        label: "Buket bunga",
        description: "Penerima memilih bunga untuk dirangkai sendiri.",
        toggleable: true,
        fields: [
          { key: "ajakan", type: "text", label: "Ajakan", max: 80 },
          { key: "pesan", type: "text", label: "Pesan setelah buket jadi", max: 120 },
        ],
      },
      {
        id: "pertanyaan",
        label: "Pertanyaan manis",
        description: "Tombol \"tidak\" akan kabur saat didekati.",
        toggleable: true,
        fields: [
          { key: "tanya", type: "text", label: "Pertanyaan", required: true, max: 100 },
          { key: "ya", type: "text", label: "Tombol ya", max: 20 },
          { key: "tidak", type: "text", label: "Tombol tidak", max: 20 },
          { key: "jawaban", type: "text", label: "Pesan saat menjawab ya", max: 120 },
        ],
      },
      {
        id: "hitungMundur",
        label: "Hitung mundur",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 60 },
          { key: "target", type: "datetime", label: "Menuju tanggal & jam (WIB)", required: true },
        ],
      },
      {
        id: "penutup",
        label: "Penutup",
        toggleable: true,
        fields: [
          { key: "pesan", type: "textarea", label: "Pesan penutup", max: 300, rows: 2 },
          { key: "dari", type: "text", label: "Tanda tangan", max: 60 },
        ],
      },
    ],
  },
  sample: {
    theme: { palette: "mawar", font: "manis", music: null, spotify: null },
    sections: {
      sampul: { visible: true, untuk: "Alya", dari: "Bima", ajakan: "Ada sesuatu untukmu… ketuk kadonya!" },
      surat: {
        visible: true,
        pembuka: "Hai, Alya",
        isi:
          "Jarak kita mungkin ratusan kilometer, tapi setiap hari rasanya kamu tetap dekat.\n\nTerima kasih sudah sabar, sudah percaya, dan sudah jadi tempat pulang paling nyaman. Hadiah kecil ini cuma pengingat: aku selalu di sini.",
        penutup: "Yang selalu rindu,",
      },
      galeri: {
        visible: true,
        foto: [
          { gambar: "", keterangan: "Kencan pertama" },
          { gambar: "", keterangan: "Hujan di Bogor" },
          { gambar: "", keterangan: "Ulang tahunmu" },
        ],
      },
      buket: { visible: true, ajakan: "Rangkai buketmu sendiri: pilih 3 bunga favoritmu.", pesan: "Buket ini untukmu, secantik senyummu 💐" },
      pertanyaan: { visible: true, tanya: "Mau video call nanti malam?", ya: "Mau!", tidak: "Nggak", jawaban: "Yeay! Sampai nanti malam ya 💕" },
      hitungMundur: { visible: true, judul: "Menuju hari kita bertemu", target: "2027-02-14T10:00" },
      penutup: { visible: true, pesan: "Sampai jumpa di hari itu. Jaga dirimu baik-baik.", dari: "Bima" },
    },
  },
};
