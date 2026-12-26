import type { TemplateDefinition } from "../types";

type Spec = Omit<TemplateDefinition, "Component" | "Thumbnail">;

export const photoboothUltahSpec: Spec = {
  key: "photobooth-ultah",
  name: "Photobooth Ulang Tahun",
  music: true,
  theme: {
    palettes: [
      { id: "maroon", label: "Vintage maroon", colors: { bg: "#7a1712", surface: "#f4ead8", primary: "#f2b233", accent: "#c8281e", text: "#f4ead8", muted: "#d9b9a8" } },
      { id: "anggur", label: "Anggur gelap", colors: { bg: "#3e0d12", surface: "#efe3cf", primary: "#e9a93a", accent: "#d0453a", text: "#f3e6d3", muted: "#c7a69a" } },
    ],
    fonts: [
      { id: "tulisan", label: "Tulisan tangan", heading: "caveat", body: "nunito" },
      { id: "klasik", label: "Klasik", heading: "playfair", body: "lora" },
    ],
  },
  schema: {
    sections: [
      {
        id: "pembuka",
        label: "Pembuka & PIN",
        description: "Penerima memasukkan PIN untuk membuka kado. PIN ini hiasan, bukan pengaman — jangan pakai PIN penting.",
        toggleable: false,
        fields: [
          { key: "untuk", type: "text", label: "Untuk", required: true, max: 30 },
          { key: "dari", type: "text", label: "Dari", max: 30 },
          {
            key: "pin",
            type: "text",
            label: "PIN pembuka",
            required: true,
            max: 6,
            inputMode: "numeric",
            pattern: "^\\d{4,6}$",
            patternMessage: "PIN harus 4–6 angka.",
            help: "4–6 angka, mis. tanggal lahirnya (DDMM).",
          },
          { key: "petunjuk", type: "text", label: "Petunjuk PIN", max: 60, placeholder: "tanggal ulang tahunmu (DDMM)" },
        ],
      },
      {
        id: "kaset",
        label: "Kaset lagu",
        description: "Pop-up kaset berisi lagu kalian. Pilih lagunya di bagian Musik di atas (pustaka Bukado atau Spotify).",
        toggleable: true,
        fields: [
          { key: "label", type: "text", label: "Tulisan label kaset", max: 40, placeholder: "lagu favorit kita" },
          { key: "judul", type: "text", label: "Judul lagu", max: 60 },
          { key: "penyanyi", type: "text", label: "Penyanyi", max: 60 },
        ],
      },
      {
        id: "peta",
        label: "Peta dunia",
        description: "Tempat-tempat yang pernah kalian jelajahi. Foto melayang di atas tiap pin.",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 40, placeholder: "jejak kita di dunia" },
          {
            key: "titik",
            type: "list",
            label: "Tempat",
            itemLabel: "Tempat",
            min: 1,
            max: 8,
            item: [
              { key: "nama", type: "text", label: "Nama tempat", max: 30 },
              { key: "koordinat", type: "coords", label: "Koordinat" },
              { key: "waktu", type: "text", label: "Waktu", max: 30 },
              { key: "cerita", type: "text", label: "Cerita singkat", max: 160 },
              { key: "gambar", type: "image", label: "Foto di tempat ini", aspect: 4 / 5 },
            ],
          },
        ],
      },
      {
        id: "roda",
        label: "Roda kenangan",
        description: "Piringan foto bergaya reel proyektor jadul yang berputar. Isi 4–12 foto.",
        toggleable: true,
        fields: [
          { key: "label", type: "text", label: "Label atas", max: 16, placeholder: "DISC 1" },
          { key: "judul", type: "text", label: "Judul tengah", max: 14, placeholder: "MEMORIES" },
          { key: "bulan", type: "text", label: "Bulan / keterangan bawah", max: 14, placeholder: "DES" },
          { key: "atas", type: "text", label: "Tulisan pojok atas", max: 24, placeholder: "mood bulan ini." },
          { key: "bawah", type: "text", label: "Tulisan pojok bawah", max: 28, placeholder: "mengabadikan hidup." },
          {
            key: "foto",
            type: "list",
            label: "Foto",
            itemLabel: "Foto",
            min: 4,
            max: 12,
            item: [
              { key: "gambar", type: "image", label: "Foto", aspect: 1 },
              { key: "keterangan", type: "text", label: "Keterangan", max: 40 },
            ],
          },
        ],
      },
      {
        id: "buku",
        label: "Buku kenangan 3D",
        toggleable: true,
        fields: [
          { key: "sampul", type: "text", label: "Judul sampul", max: 24, placeholder: "happy birthday" },
          { key: "subjudul", type: "text", label: "Subjudul", max: 40 },
          { key: "pembuka", type: "textarea", label: "Halaman pembuka", max: 240, rows: 3 },
          {
            key: "halaman",
            type: "list",
            label: "Halaman foto",
            itemLabel: "Halaman",
            min: 1,
            max: 12,
            item: [
              { key: "gambar", type: "image", label: "Foto", aspect: 4 / 5 },
              { key: "keterangan", type: "text", label: "Keterangan", max: 50 },
              { key: "tanggal", type: "text", label: "Tanggal / waktu", max: 24 },
            ],
          },
          { key: "penutup", type: "textarea", label: "Halaman penutup", max: 240, rows: 3 },
        ],
      },
      {
        id: "photobooth",
        label: "Photobooth",
        description: "Kamu berfoto duluan (2 frame). Penerima melengkapi 2 frame lagi, lalu strip gabungannya bisa diunduh kalian berdua dan muncul di dashboard-mu.",
        toggleable: false,
        fields: [
          { key: "judul", type: "text", label: "Tulisan di strip", max: 30, placeholder: "happy birthday!" },
          { key: "tanggal", type: "text", label: "Tanggal di strip", max: 20, placeholder: "26.12.2026" },
          { key: "foto1", type: "image", label: "Foto kamu #1", aspect: 4 / 3, camera: true },
          { key: "foto2", type: "image", label: "Foto kamu #2", aspect: 4 / 3, camera: true },
        ],
      },
      {
        id: "surat",
        label: "Surat",
        toggleable: false,
        fields: [
          { key: "isi", type: "textarea", label: "Isi surat", required: true, max: 2000, rows: 6 },
          { key: "ttd", type: "text", label: "Tanda tangan", max: 40 },
        ],
      },
    ],
  },
  sample: {
    theme: { palette: "maroon", font: "tulisan", music: null, spotify: null },
    sections: {
      pembuka: { visible: true, untuk: "Nadia", dari: "Dimas", pin: "2612", petunjuk: "tanggal ulang tahunmu (DDMM)" },
      kaset: { visible: true, label: "lagu favorit kita", judul: "Lagu Kita", penyanyi: "Bukado Band" },
      peta: {
        visible: true,
        judul: "jejak kita di dunia",
        titik: [
          { nama: "Bandung", koordinat: "-6.9175,107.6191", waktu: "Jan 2024", cerita: "Tempat semuanya dimulai.", gambar: "" },
          { nama: "Bali", koordinat: "-8.65,115.2167", waktu: "Jun 2024", cerita: "Sunset pertama kita berdua.", gambar: "" },
          { nama: "Tokyo", koordinat: "35.6762,139.6503", waktu: "Mar 2025", cerita: "Sakura & ramen jam dua pagi.", gambar: "" },
          { nama: "Paris", koordinat: "48.8584,2.2945", waktu: "Sep 2025", cerita: "Tersesat, tapi bareng kamu.", gambar: "" },
          { nama: "Istanbul", koordinat: "41.0082,28.9784", waktu: "Des 2025", cerita: "Teh hangat di tepi Bosphorus.", gambar: "" },
        ],
      },
      roda: {
        visible: true,
        label: "DISC 1",
        judul: "MEMORIES",
        bulan: "DES",
        atas: "mood bulan ini.",
        bawah: "mengabadikan hidup.",
        foto: [
          "Nonton bareng", "Makan malam", "Jalan sore", "Ulang tahun teman", "Kafe favorit", "Hujan-hujanan",
          "Karaoke", "Pantai", "Konser", "Masak bareng", "Piknik", "Foto booth",
        ].map((keterangan) => ({ gambar: "", keterangan })),
      },
      buku: {
        visible: true,
        sampul: "happy birthday",
        subjudul: "satu tahun lagi bersamamu",
        pembuka: "Buku kecil ini isinya kamu, kamu, dan kamu. Balik pelan-pelan, ya.",
        halaman: [
          { gambar: "", keterangan: "Study date pertama", tanggal: "Jan 2025" },
          { gambar: "", keterangan: "Foto gemas dulu", tanggal: "Mar 2025" },
          { gambar: "", keterangan: "Blok M date", tanggal: "Mei 2025" },
          { gambar: "", keterangan: "Konser pertama", tanggal: "Agu 2025" },
          { gambar: "", keterangan: "Ramen jam 2 pagi", tanggal: "Okt 2025" },
          { gambar: "", keterangan: "Ulang tahunmu tahun lalu", tanggal: "Des 2025" },
        ],
        penutup: "Halaman berikutnya kita isi bareng tahun ini.",
      },
      photobooth: { visible: true, judul: "happy birthday, nadia!", tanggal: "26.12.2026", foto1: "", foto2: "" },
      surat: {
        visible: true,
        isi: "Selamat ulang tahun, Nadia!\n\nTerima kasih sudah jadi orang paling seru buat diajak nyasar, ngerjain soal sambil dengerin lagu, dan ketawa sampai sakit perut. Semoga tahun ini penuh hal baik — dan aku boleh ada di banyak momennya.\n\nTegur aku kalau keliru, telpon aku kalau kangen.",
        ttd: "Dimas",
      },
    },
  },
};
