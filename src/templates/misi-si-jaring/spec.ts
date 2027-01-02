import type { TemplateDefinition } from "../types";

type Spec = Omit<TemplateDefinition, "Component" | "Thumbnail">;

/*
 * Misi Si Jaring — kado ulang tahun berbentuk permainan pendek bergaya komik tinta.
 * Penerima turun dari atas kota ke gang, mencari benda di kotak perkakas, menjawab
 * kuis dan meniup lilin di atap, lalu melewati lorong waktu berisi foto kenangan.
 * Si Jaring adalah tokoh orisinal Bukado.
 */
export const misiSiJaringSpec: Spec = {
  key: "misi-si-jaring",
  name: "Misi Si Jaring",
  music: true,
  theme: {
    palettes: [
      { id: "merah", label: "Merah komik", colors: { bg: "#F3E2BF", surface: "#FFF9EC", primary: "#C2182B", accent: "#E8434F", text: "#121013", muted: "#5C5558" } },
      { id: "jingga", label: "Jingga senja", colors: { bg: "#F6DDB4", surface: "#FFF7E8", primary: "#B33A12", accent: "#EC6A2C", text: "#14100D", muted: "#61564E" } },
      { id: "marun", label: "Marun malam", colors: { bg: "#E6D7CF", surface: "#FBF4F0", primary: "#84163A", accent: "#CF3E68", text: "#150E12", muted: "#5E5157" } },
    ],
    fonts: [
      { id: "komik", label: "Komik", heading: "fredoka", body: "nunito" },
      { id: "tegas", label: "Tegas", heading: "outfit", body: "outfit" },
      { id: "tulisan", label: "Tulisan tangan", heading: "caveat", body: "nunito" },
    ],
  },
  schema: {
    sections: [
      {
        id: "pembuka",
        label: "Pembuka",
        description: "Peta kota dari atas, lalu kamera turun ke gang.",
        toggleable: false,
        fields: [
          { key: "untuk", type: "text", label: "Untuk", required: true, max: 30 },
          { key: "dari", type: "text", label: "Dari", max: 30 },
          { key: "kalimat", type: "text", label: "Kalimat pembuka", max: 80, placeholder: "Ada misi rahasia khusus buat kamu" },
        ],
      },
      {
        id: "kotak",
        label: "Misi 1: kotak perkakas",
        description: "Penerima menyingkirkan perkakas untuk menemukan benda di fotomu.",
        toggleable: true,
        fields: [
          { key: "foto", type: "image", label: "Foto benda yang dicari", aspect: 1, camera: true, help: "Paling bagus: satu benda, terang, dan memenuhi foto." },
          { key: "nama", type: "text", label: "Nama benda", required: true, max: 30, placeholder: "Liontin hati" },
          { key: "petunjuk", type: "text", label: "Petunjuk", max: 90, help: "Muncul bila bendanya belum ketemu setelah 25 detik." },
          { key: "pesan", type: "text", label: "Kalimat setelah ketemu", max: 120 },
        ],
      },
      {
        id: "kuis",
        label: "Misi 2: kuis dan lilin",
        description: "Pertanyaan iseng tentang hari ini, lalu meniup lilin. Jawaban yang benar adalah nama hari saat kado dibuka.",
        toggleable: true,
        fields: [
          { key: "pertanyaan", type: "text", label: "Pertanyaan", required: true, max: 80 },
          { key: "balasUltah", type: "text", label: "Balasan untuk “Hari ulang tahunku!”", max: 100 },
          { key: "balasGakTahu", type: "text", label: "Balasan untuk “Gak tahu”", max: 100 },
          { key: "balasBenar", type: "text", label: "Balasan untuk jawaban benar", max: 100 },
          { key: "lilin", type: "select", label: "Jumlah lilin", required: true, options: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ value: String(n), label: String(n) })) },
        ],
      },
      {
        id: "lorong",
        label: "Misi 3: lorong waktu",
        description: "Lorong 3D berisi foto kenangan. Penerima mengumpulkan lima pecahan jam.",
        toggleable: true,
        fields: [
          {
            key: "foto",
            type: "list",
            label: "Kenangan",
            itemLabel: "Kenangan",
            min: 1,
            max: 12,
            item: [
              { key: "gambar", type: "image", label: "Foto", aspect: 4 / 5, camera: true },
              { key: "judul", type: "text", label: "Judul", max: 40 },
              { key: "cerita", type: "textarea", label: "Cerita singkat", max: 300, rows: 3 },
            ],
          },
        ],
      },
      {
        id: "ucapan",
        label: "Ucapan",
        description: "Muncul setelah semua misi selesai.",
        toggleable: false,
        fields: [
          { key: "judul", type: "text", label: "Judul", required: true, max: 60 },
          { key: "pesan", type: "textarea", label: "Pesan", required: true, max: 1200, rows: 7 },
        ],
      },
      {
        id: "undangan",
        label: "Undangan makan malam",
        description: "Penerima menandatangani bila setuju. Tanda tangannya muncul di dashboard kamu.",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", required: true, max: 40 },
          { key: "waktu", type: "datetime", label: "Tanggal & jam (WIB)", required: true },
          { key: "tempat", type: "text", label: "Tempat", required: true, max: 80 },
          { key: "peta", type: "url", label: "Link peta (opsional)", placeholder: "https://maps.app.goo.gl/…" },
          { key: "catatan", type: "textarea", label: "Catatan", max: 200, rows: 2 },
          { key: "setuju", type: "text", label: "Kalimat persetujuan", max: 90 },
        ],
      },
    ],
  },
  sample: {
    theme: { palette: "merah", font: "komik", music: null, spotify: null },
    sections: {
      pembuka: { visible: true, untuk: "Nadira", dari: "Raka", kalimat: "Ada misi rahasia khusus buat kamu" },
      kotak: { visible: true, foto: "", nama: "Liontin hati", petunjuk: "Coba singkirkan perkakas di bagian tengah.", pesan: "Ini yang kamu cari-cari dari bulan lalu, kan?" },
      kuis: {
        visible: true,
        pertanyaan: "Kamu tahu hari ini hari apa?",
        balasUltah: "Betul juga, tapi aku nanya nama harinya!",
        balasGakTahu: "Masa gak tahu? Intip kalender dulu, sana.",
        balasBenar: "Hahaha! Iya, sekalian hari ulang tahunmu.",
        lilin: "5",
      },
      lorong: {
        visible: true,
        foto: [
          { gambar: "", judul: "Senja pertama", cerita: "Kita datang untuk lihat matahari terbenam, lalu lupa pulang." },
          { gambar: "", judul: "Pasirnya ikut pulang", cerita: "Seminggu kemudian pasirnya masih ada di tasmu." },
          { gambar: "", judul: "Piknik sebelum hujan", cerita: "Lima menit setelah foto ini, semuanya basah." },
          { gambar: "", judul: "Kota dari atap", cerita: "Kamu hafal nama jalannya, aku hafal wajahmu." },
          { gambar: "", judul: "Dua cangkir", cerita: "Kopimu dingin karena kamu terus bercerita." },
        ],
      },
      ucapan: {
        visible: true,
        judul: "Selamat ulang tahun ya, sayang",
        pesan: "Semua misinya selesai, dan hadiahnya ternyata kamu sendiri.\n\nTerima kasih sudah jadi orang yang paling sabar, paling ribut, dan paling aku tunggu setiap hari. Semoga tahun ini lebih baik padamu.\n\nRaka",
      },
      undangan: {
        visible: true,
        judul: "Makan malam, yuk",
        waktu: "2027-02-14T19:00",
        tempat: "Warung Senja, lantai atas",
        peta: "",
        catatan: "Pakai baju yang nyaman. Kuenya aku yang bawa.",
        setuju: "Aku setuju datang dan makan sampai kenyang.",
      },
    },
  },
};
