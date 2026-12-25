import type { TemplateDefinition } from "../types";

type Spec = Omit<TemplateDefinition, "Component" | "Thumbnail">;

export const kolamTenangSpec: Spec = {
  key: "kolam-tenang",
  name: "Kolam Tenang",
  music: true,
  theme: {
    // Warna utama template diatur CSS-nya sendiri (terang/gelap); palet di sini
    // memilih mode dan dipakai editor untuk contoh warna.
    palettes: [
      { id: "siang", label: "Siang", colors: { bg: "#F8EFE0", surface: "#FFFAF2", primary: "#C4203A", accent: "#5AA9AB", text: "#3B2026", muted: "#86656A" } },
      { id: "malam", label: "Malam", colors: { bg: "#2A2125", surface: "#261C20", primary: "#FF7D8F", accent: "#2D6F74", text: "#F7E9E1", muted: "#C9AEB1" } },
    ],
    fonts: [{ id: "lembut", label: "Lembut", heading: "fredoka", body: "nunito" }],
  },
  schema: {
    sections: [
      {
        id: "pembuka",
        label: "Layar pembuka",
        description: "Layar penuh kucing & bunga dengan tombol \"Buka hadiahmu\".",
        toggleable: false,
        fields: [
          { key: "untuk", type: "text", label: "Untuk", required: true, max: 30 },
          { key: "dari", type: "text", label: "Dari", max: 30 },
          { key: "bisikan", type: "text", label: "Tulisan kecil di atas", max: 50, placeholder: "psst… sebuah rahasia kecil" },
          { key: "judul", type: "text", label: "Judul pembuka", max: 60, placeholder: "sesuatu yang indah akan terjadi" },
        ],
      },
      {
        id: "kolam",
        label: "Kolam",
        description: "Kolam beriak dengan ikan koi. Penerima mengetuk air untuk memberi makan ikan.",
        toggleable: false,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 40, placeholder: "Kolam Tenang" },
          { key: "sejak", type: "date", label: "Tanggal jadian", help: "Untuk hitungan \"sudah … hari kita bersama\". Kosongkan untuk menyembunyikan." },
        ],
      },
      {
        id: "surat",
        label: "Surat",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 60 },
          { key: "pengantar", type: "textarea", label: "Pengantar", max: 300, rows: 2 },
          { key: "isi", type: "textarea", label: "Isi surat", required: true, max: 2000, rows: 8, help: "Pisahkan paragraf dengan baris kosong. Ditampilkan dengan efek mengetik." },
        ],
      },
      {
        id: "foto",
        label: "Foto polaroid",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 60 },
          {
            key: "foto",
            type: "list",
            label: "Foto",
            itemLabel: "Foto",
            max: 9,
            item: [
              { key: "gambar", type: "image", label: "Foto", aspect: 4 / 5 },
              { key: "keterangan", type: "text", label: "Keterangan", max: 40 },
            ],
          },
        ],
      },
      {
        id: "buket",
        label: "Buket alasan",
        description: "Tiap bunga yang dipetik menampilkan satu alasan.",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 60 },
          { key: "alasan", type: "list", label: "Alasan sayang", itemLabel: "Alasan", min: 1, max: 20, item: [{ key: "teks", type: "text", label: "Alasan", max: 120 }] },
        ],
      },
      {
        id: "lagu",
        label: "Kotak musik",
        description: "Memutar musik pilihanmu (pustaka/Spotify). Tanpa musik, diputar melodi kotak musik bawaan.",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 60 },
          { key: "keterangan", type: "text", label: "Keterangan", max: 120 },
        ],
      },
      {
        id: "peta",
        label: "Peta kenangan",
        description: "Titik di peta dibuat otomatis sesuai urutan kenangan.",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 60 },
          {
            key: "kenangan",
            type: "list",
            label: "Kenangan",
            itemLabel: "Kenangan",
            min: 1,
            max: 6,
            item: [
              { key: "nama", type: "text", label: "Nama tempat", max: 30 },
              { key: "waktu", type: "text", label: "Waktu", max: 30, placeholder: "Januari 2025" },
              { key: "cerita", type: "text", label: "Cerita singkat", max: 200 },
            ],
          },
        ],
      },
      {
        id: "tanya",
        label: "Pertanyaan cinta",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 60 },
          { key: "pertanyaan", type: "list", label: "Pertanyaan", itemLabel: "Pertanyaan", min: 1, max: 15, item: [{ key: "teks", type: "text", label: "Pertanyaan", max: 120 }] },
        ],
      },
      {
        id: "hitung",
        label: "Hitung mundur",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 60 },
          { key: "target", type: "date", label: "Menuju tanggal", required: true },
        ],
      },
      {
        id: "penutup",
        label: "Penutup",
        toggleable: false,
        fields: [{ key: "pesan", type: "text", label: "Pesan penutup", max: 80, placeholder: "dibuat pelan-pelan, khusus untukmu." }],
      },
    ],
  },
  sample: {
    theme: { palette: "siang", font: "lembut", music: null, spotify: null },
    sections: {
      pembuka: { visible: true, untuk: "Kamu", dari: "Aku", bisikan: "psst… sebuah rahasia kecil", judul: "sesuatu yang indah akan terjadi" },
      kolam: { visible: true, judul: "Kolam Tenang", sejak: "2025-01-12" },
      surat: {
        visible: true,
        judul: "Sebuah catatan di air",
        pengantar: "Aku menyimpan foto, buket, lagu, peta kenangan, dan beberapa pertanyaan di sini. Buka pelan-pelan, ya.",
        isi: "Sayangku,\n\nAku mengemas foto, sebuket bunga, sebuah lagu kecil, peta kenangan, dan beberapa pertanyaan ke dalam satu hadiah ini.\n\nBuka satu per satu, pelan-pelan saja. Aku ada di setiap bagiannya.\n\nSelalu,",
      },
      foto: {
        visible: true,
        judul: "Potongan hari-hari kita",
        foto: [
          { gambar: "", keterangan: "Senja pertama kita" },
          { gambar: "", keterangan: "Jalan pagi tanpa rencana" },
          { gambar: "", keterangan: "Pantai, angin, dan kamu" },
          { gambar: "", keterangan: "Malam penuh bintang" },
          { gambar: "", keterangan: "Pulang bersama" },
        ],
      },
      buket: {
        visible: true,
        judul: "Satu bunga, satu alasan",
        alasan: [
          "Caramu tertawa sampai matamu hilang.",
          "Kamu selalu ingat hal-hal kecil yang kuceritakan.",
          "Pelukanmu terasa seperti pulang.",
          "Kamu sabar, bahkan saat aku menyebalkan.",
          "Pesan \"sudah makan?\" darimu setiap hari.",
          "Kamu membuat hari biasa terasa seperti liburan.",
          "Kamu percaya padaku lebih dari aku sendiri.",
          "Kita bisa diam berdua dan tetap nyaman.",
          "Karena kamu adalah kamu, dan itu cukup.",
        ].map((teks) => ({ teks })),
      },
      lagu: { visible: true, judul: "Kotak musik kita", keterangan: "Melodi kecil yang kubuat khusus untuk hari ini." },
      peta: {
        visible: true,
        judul: "Tempat-tempat yang jadi milik kita",
        kenangan: [
          { nama: "Pulau Pertemuan", waktu: "Januari 2025", cerita: "Tempat kita pertama kali bertukar sapa. Kamu memesan minuman yang sama denganku." },
          { nama: "Teluk Kencan", waktu: "Februari 2025", cerita: "Kencan pertama. Hujan turun, payungnya cuma satu, dan itu justru yang terbaik." },
          { nama: "Pantai Liburan", waktu: "Juli 2025", cerita: "Liburan pertama berdua. Matahari terbenam paling oranye yang pernah kulihat." },
          { nama: "Rumah Kita", waktu: "Hari ini", cerita: "Di mana pun kamu berada, di situlah rumah. Titik berikutnya kita isi bersama." },
        ],
      },
      tanya: {
        visible: true,
        judul: "Jawab sambil senyum, ya",
        pertanyaan: [
          "Kapan pertama kali kamu merasa kita cocok?",
          "Lagu apa yang selalu mengingatkanmu padaku?",
          "Momen kecil bersamaku yang paling kamu sukai?",
          "Kalau besok kita bisa pergi ke mana saja, ke mana?",
          "Kebiasaan konyolku yang diam-diam kamu suka?",
          "Satu kata untuk menggambarkan kita?",
          "Apa yang paling kamu rindukan saat kita berjauhan?",
        ].map((teks) => ({ teks })),
      },
      hitung: { visible: true, judul: "Menuju hari spesial kita", target: "2027-02-14" },
      penutup: { visible: true, pesan: "dibuat pelan-pelan, khusus untukmu." },
    },
  },
};
