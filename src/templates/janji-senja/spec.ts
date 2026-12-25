import type { TemplateDefinition } from "../types";

type Spec = Omit<TemplateDefinition, "Component" | "Thumbnail">;

export const janjiSenjaSpec: Spec = {
  key: "janji-senja",
  name: "Janji Senja",
  music: true,
  theme: {
    palettes: [
      { id: "senja", label: "Senja", colors: { bg: "#FFF6EE", surface: "#FFFFFF", primary: "#A8462F", accent: "#E9965B", text: "#3B2A25", muted: "#7E6760" } },
      { id: "malam", label: "Malam", colors: { bg: "#1F1A2E", surface: "#2B2440", primary: "#F2C27B", accent: "#E58A8A", text: "#F6EFE6", muted: "#BDB3C9" } },
      { id: "sage", label: "Sage", colors: { bg: "#F3F5EF", surface: "#FFFFFF", primary: "#4F6B4A", accent: "#C9A96E", text: "#26302A", muted: "#66705F" } },
    ],
    fonts: [
      { id: "klasik", label: "Klasik", heading: "playfair", body: "lora" },
      { id: "romantis", label: "Romantis", heading: "greatVibes", body: "lora" },
    ],
  },
  schema: {
    sections: [
      {
        id: "sampul",
        label: "Sampul",
        description: "Layar pertama sebelum tamu membuka undangan.",
        toggleable: false,
        fields: [
          { key: "salam", type: "text", label: "Judul kecil", max: 40, placeholder: "Undangan Pernikahan" },
          { key: "namaSatu", type: "text", label: "Nama panggilan mempelai 1", required: true, max: 30 },
          { key: "namaDua", type: "text", label: "Nama panggilan mempelai 2", required: true, max: 30 },
          { key: "tanggal", type: "date", label: "Tanggal pernikahan", required: true },
          { key: "foto", type: "image", label: "Foto sampul", aspect: 3 / 4 },
        ],
      },
      {
        id: "pembuka",
        label: "Salam pembuka",
        toggleable: true,
        fields: [
          { key: "salam", type: "text", label: "Salam", max: 80 },
          { key: "kutipan", type: "textarea", label: "Kutipan / doa", max: 500, rows: 4 },
          { key: "sumber", type: "text", label: "Sumber kutipan", max: 80 },
        ],
      },
      {
        id: "mempelai",
        label: "Mempelai",
        toggleable: true,
        fields: [
          { key: "namaLengkapSatu", type: "text", label: "Nama lengkap mempelai 1", max: 80 },
          { key: "orangTuaSatu", type: "text", label: "Putra/putri dari", max: 120 },
          { key: "fotoSatu", type: "image", label: "Foto mempelai 1", aspect: 1 },
          { key: "namaLengkapDua", type: "text", label: "Nama lengkap mempelai 2", max: 80 },
          { key: "orangTuaDua", type: "text", label: "Putra/putri dari", max: 120 },
          { key: "fotoDua", type: "image", label: "Foto mempelai 2", aspect: 1 },
        ],
      },
      {
        id: "acara",
        label: "Acara",
        toggleable: true,
        fields: [
          {
            key: "daftar",
            type: "list",
            label: "Daftar acara",
            itemLabel: "Acara",
            min: 1,
            max: 4,
            item: [
              { key: "nama", type: "text", label: "Nama acara", required: true, max: 40 },
              { key: "tanggal", type: "date", label: "Tanggal", required: true },
              { key: "mulai", type: "time", label: "Mulai" },
              { key: "selesai", type: "time", label: "Selesai" },
              { key: "tempat", type: "text", label: "Tempat", max: 80 },
              { key: "alamat", type: "textarea", label: "Alamat", max: 300, rows: 2 },
              { key: "peta", type: "url", label: "Link Google Maps", placeholder: "https://maps.app.goo.gl/..." },
            ],
          },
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
              { key: "gambar", type: "image", label: "Foto", aspect: 1 },
              { key: "keterangan", type: "text", label: "Keterangan", max: 60 },
            ],
          },
        ],
      },
      {
        id: "cerita",
        label: "Kisah kami",
        toggleable: true,
        fields: [
          {
            key: "momen",
            type: "list",
            label: "Momen",
            itemLabel: "Momen",
            max: 6,
            item: [
              { key: "waktu", type: "text", label: "Waktu", max: 30, placeholder: "2021" },
              { key: "judul", type: "text", label: "Judul", max: 60 },
              { key: "isi", type: "textarea", label: "Cerita", max: 400, rows: 3 },
            ],
          },
        ],
      },
      {
        id: "amplop",
        label: "Amplop digital",
        toggleable: true,
        fields: [
          { key: "pesan", type: "textarea", label: "Pesan", max: 300, rows: 2 },
          {
            key: "rekening",
            type: "list",
            label: "Rekening / dompet digital",
            itemLabel: "Rekening",
            max: 3,
            item: [
              { key: "bank", type: "text", label: "Bank / e-wallet", required: true, max: 30 },
              { key: "nomor", type: "text", label: "Nomor", required: true, max: 40 },
              { key: "atasNama", type: "text", label: "Atas nama", max: 60 },
            ],
          },
        ],
      },
      {
        id: "penutup",
        label: "Penutup",
        toggleable: true,
        fields: [
          { key: "pesan", type: "textarea", label: "Pesan penutup", max: 500, rows: 3 },
          { key: "tandaTangan", type: "text", label: "Tanda tangan", max: 80 },
        ],
      },
    ],
  },
  sample: {
    theme: { palette: "senja", font: "romantis", music: null, spotify: null },
    sections: {
      sampul: { visible: true, salam: "Undangan Pernikahan", namaSatu: "Raka", namaDua: "Nadia", tanggal: "2027-06-12", foto: "" },
      pembuka: {
        visible: true,
        salam: "Dengan memohon rahmat Tuhan Yang Maha Esa",
        kutipan:
          "Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan untukmu dari jenismu sendiri, agar kamu merasa tenteram kepadanya.",
        sumber: "QS. Ar-Rum: 21",
      },
      mempelai: {
        visible: true,
        namaLengkapSatu: "Raka Pradipta",
        orangTuaSatu: "Putra dari Bapak Hendra & Ibu Lestari",
        fotoSatu: "",
        namaLengkapDua: "Nadia Salsabila",
        orangTuaDua: "Putri dari Bapak Yusuf & Ibu Ratna",
        fotoDua: "",
      },
      acara: {
        visible: true,
        daftar: [
          { nama: "Akad Nikah", tanggal: "2027-06-12", mulai: "08:00", selesai: "10:00", tempat: "Masjid Al-Ikhlas", alamat: "Jl. Melati No. 12, Bandung", peta: "https://maps.google.com/?q=Bandung" },
          { nama: "Resepsi", tanggal: "2027-06-12", mulai: "11:00", selesai: "14:00", tempat: "Gedung Serbaguna Cempaka", alamat: "Jl. Cempaka Raya No. 5, Bandung", peta: "https://maps.google.com/?q=Bandung" },
        ],
      },
      hitungMundur: { visible: true, judul: "Menuju hari bahagia", target: "2027-06-12T08:00" },
      galeri: {
        visible: true,
        foto: [
          { gambar: "", keterangan: "Pertama bertemu" },
          { gambar: "", keterangan: "Liburan pertama" },
          { gambar: "", keterangan: "Lamaran" },
        ],
      },
      cerita: {
        visible: true,
        momen: [
          { waktu: "2021", judul: "Bertemu", isi: "Berawal dari satu kepanitiaan kampus, obrolan kecil berubah jadi kebiasaan." },
          { waktu: "2024", judul: "Lamaran", isi: "Di bawah langit senja, satu pertanyaan sederhana dijawab dengan senyum." },
        ],
      },
      amplop: {
        visible: true,
        pesan: "Doa restu Anda adalah hadiah terindah. Bagi yang ingin mengirim tanda kasih, dapat melalui:",
        rekening: [{ bank: "Bank Contoh", nomor: "1234567890", atasNama: "Raka Pradipta" }],
      },
      penutup: {
        visible: true,
        pesan: "Merupakan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.",
        tandaTangan: "Raka & Nadia",
      },
    },
  },
};
