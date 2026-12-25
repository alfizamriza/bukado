import type { TemplateDefinition } from "../types";

type Spec = Omit<TemplateDefinition, "Component" | "Thumbnail">;

export const tiupLilinSpec: Spec = {
  key: "tiup-lilin",
  name: "Tiup Lilin",
  music: true,
  theme: {
    palettes: [
      { id: "permen", label: "Permen", colors: { bg: "#FFF3F8", surface: "#FFFFFF", primary: "#D63C83", accent: "#FFB547", text: "#3A1830", muted: "#86627A" } },
      { id: "langit", label: "Langit", colors: { bg: "#EEF5FF", surface: "#FFFFFF", primary: "#2F5FD0", accent: "#FF8A5B", text: "#16233F", muted: "#5D6B88" } },
      { id: "lemon", label: "Lemon", colors: { bg: "#FFFBEA", surface: "#FFFFFF", primary: "#2E8A6E", accent: "#F2A516", text: "#23302A", muted: "#66736B" } },
    ],
    fonts: [
      { id: "ceria", label: "Ceria", heading: "fredoka", body: "nunito" },
      { id: "tulisan", label: "Tulisan tangan", heading: "caveat", body: "nunito" },
    ],
  },
  schema: {
    sections: [
      {
        id: "sampul",
        label: "Sampul",
        toggleable: false,
        fields: [
          { key: "salam", type: "text", label: "Judul", max: 40, placeholder: "Selamat Ulang Tahun" },
          { key: "nama", type: "text", label: "Nama yang berulang tahun", required: true, max: 30 },
          { key: "umur", type: "text", label: "Umur (opsional)", max: 4, placeholder: "25" },
          { key: "foto", type: "image", label: "Foto", aspect: 1 },
        ],
      },
      {
        id: "kue",
        label: "Kue & lilin",
        description: "Kue interaktif: lilin padam saat diketuk.",
        toggleable: true,
        fields: [
          { key: "ajakan", type: "text", label: "Ajakan", max: 60, placeholder: "Make a wish, lalu tiup lilinnya!" },
          {
            key: "jumlahLilin",
            type: "select",
            label: "Jumlah lilin",
            required: true,
            options: ["1", "2", "3", "4", "5"].map((v) => ({ value: v, label: `${v} lilin` })),
          },
          { key: "setelahTiup", type: "text", label: "Pesan setelah lilin padam", max: 80 },
        ],
      },
      {
        id: "ucapan",
        label: "Ucapan",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 60 },
          { key: "isi", type: "textarea", label: "Isi ucapan", required: true, max: 1500, rows: 6, help: "Ditampilkan dengan efek mengetik." },
          { key: "dari", type: "text", label: "Dari", max: 60 },
        ],
      },
      {
        id: "galeri",
        label: "Galeri polaroid",
        toggleable: true,
        fields: [
          {
            key: "foto",
            type: "list",
            label: "Foto",
            itemLabel: "Foto",
            max: 8,
            item: [
              { key: "gambar", type: "image", label: "Foto", aspect: 1 },
              { key: "keterangan", type: "text", label: "Tulisan di polaroid", max: 40 },
            ],
          },
        ],
      },
      {
        id: "kenangan",
        label: "Linimasa kenangan",
        toggleable: true,
        fields: [
          {
            key: "momen",
            type: "list",
            label: "Kenangan",
            itemLabel: "Kenangan",
            max: 6,
            item: [
              { key: "waktu", type: "text", label: "Waktu", max: 30 },
              { key: "judul", type: "text", label: "Judul", max: 60 },
              { key: "isi", type: "textarea", label: "Cerita", max: 300, rows: 2 },
            ],
          },
        ],
      },
      {
        id: "penutup",
        label: "Penutup",
        toggleable: true,
        fields: [
          { key: "pesan", type: "textarea", label: "Pesan penutup", max: 300, rows: 2 },
          { key: "dari", type: "text", label: "Dari", max: 60 },
        ],
      },
    ],
  },
  sample: {
    theme: { palette: "permen", font: "ceria", music: null, spotify: null },
    sections: {
      sampul: { visible: true, salam: "Selamat Ulang Tahun", nama: "Kirana", umur: "24", foto: "" },
      kue: { visible: true, ajakan: "Make a wish, lalu ketuk lilinnya satu per satu!", jumlahLilin: "3", setelahTiup: "Yeay! Semoga semua harapanmu terkabul ✨" },
      ucapan: {
        visible: true,
        judul: "Untuk Kirana",
        isi:
          "Selamat bertambah usia! Terima kasih sudah jadi teman yang selalu ada, dari tugas kelompok sampai curhat tengah malam.\n\nSemoga tahun ini penuh tawa, kesehatan, dan mimpi-mimpi yang satu per satu jadi nyata.",
        dari: "Sahabatmu, Dimas",
      },
      galeri: {
        visible: true,
        foto: [
          { gambar: "", keterangan: "Pantai 2023" },
          { gambar: "", keterangan: "Wisuda!" },
          { gambar: "", keterangan: "Kopi sore" },
          { gambar: "", keterangan: "Konser pertama" },
        ],
      },
      kenangan: {
        visible: true,
        momen: [
          { waktu: "2019", judul: "Kenalan", isi: "Duduk sebangku di hari pertama kuliah." },
          { waktu: "2022", judul: "Road trip", isi: "Tersesat tiga kali, tertawa tiga ratus kali." },
        ],
      },
      penutup: { visible: true, pesan: "Selamat ulang tahun sekali lagi. Ayo rayakan bareng!", dari: "Dimas" },
    },
  },
};
