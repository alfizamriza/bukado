import type { TemplateDefinition } from "../types";

type Spec = Omit<TemplateDefinition, "Component" | "Thumbnail">;

/** Pilihan ilustrasi adegan (digambar sendiri sebagai garis kapur bercahaya). */
export const ILUSTRASI = [
  { value: "tangan", label: "Dua tangan & cahaya" },
  { value: "hati", label: "Hati bercahaya" },
  { value: "bulan", label: "Bulan & dua siluet" },
  { value: "jampasir", label: "Jam pasir" },
  { value: "bintang", label: "Bintang jatuh" },
  { value: "matahari", label: "Matahari & awan" },
] as const;

/** Warna suasana adegan. */
export const SUASANA = [
  { value: "malam", label: "Malam biru" },
  { value: "senja", label: "Senja jingga" },
  { value: "mawar", label: "Merah mawar" },
  { value: "ungu", label: "Ungu lembut" },
  { value: "hutan", label: "Hijau hutan" },
  { value: "emas", label: "Emas pagi" },
] as const;

export const bukuKenanganSpec: Spec = {
  key: "buku-kenangan",
  name: "Buku Kenangan",
  music: true,
  theme: {
    palettes: [
      { id: "angkasa", label: "Angkasa", colors: { bg: "#120d24", surface: "#f4efe6", primary: "#f6c56b", accent: "#ff7aa8", text: "#fbf6ff", muted: "#b9acd6" } },
      { id: "tosca", label: "Tosca", colors: { bg: "#0f2a2c", surface: "#f1ece2", primary: "#7fe3cf", accent: "#ff9a8b", text: "#f3fffb", muted: "#a5c9c3" } },
    ],
    fonts: [
      { id: "kapur", label: "Kapur & surat", heading: "caveat", body: "nunito" },
      { id: "klasik", label: "Klasik", heading: "playfair", body: "lora" },
    ],
  },
  schema: {
    sections: [
      {
        id: "pembuka",
        label: "Pembuka",
        toggleable: false,
        fields: [
          { key: "untuk", type: "text", label: "Untuk", required: true, max: 30 },
          { key: "dari", type: "text", label: "Dari", max: 30 },
          { key: "salam", type: "text", label: "Tulisan pembuka", max: 60, placeholder: "Ada sesuatu di langit malam ini…" },
        ],
      },
      {
        id: "rasi",
        label: "Game rasi bintang",
        description: "Penerima menyambungkan bintang sesuai urutan sampai membentuk kalimat. Tiap kata jadi satu bintang.",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 40, placeholder: "Rasi Cinta" },
          { key: "kalimat", type: "text", label: "Kalimat rahasia", required: true, max: 60, help: "2–10 kata. Contoh: Aku sayang kamu sampai bulan dan kembali" },
        ],
      },
      {
        id: "adegan",
        label: "Adegan cerita",
        description: "Slide layar penuh bergaya kapur bercahaya. Ketuk untuk lanjut.",
        toggleable: true,
        fields: [
          {
            key: "slide",
            type: "list",
            label: "Adegan",
            itemLabel: "Adegan",
            min: 1,
            max: 8,
            item: [
              { key: "teks", type: "text", label: "Tulisan", max: 90 },
              { key: "ilustrasi", type: "select", label: "Ilustrasi", options: ILUSTRASI.map((o) => ({ ...o })) },
              { key: "suasana", type: "select", label: "Warna suasana", options: SUASANA.map((o) => ({ ...o })) },
            ],
          },
        ],
      },
      {
        id: "buku",
        label: "Buku kenangan 3D",
        description: "Buku yang bisa dibuka & dibalik halamannya. Satu foto per halaman.",
        toggleable: true,
        fields: [
          { key: "sampul", type: "text", label: "Judul sampul", max: 30, placeholder: "untukmu" },
          { key: "subjudul", type: "text", label: "Tulisan kecil di sampul", max: 40, placeholder: "sepucuk surat cinta" },
          { key: "pembuka", type: "textarea", label: "Catatan halaman pertama", max: 280, rows: 3 },
          {
            key: "halaman",
            type: "list",
            label: "Halaman foto",
            itemLabel: "Halaman",
            max: 12,
            item: [
              { key: "gambar", type: "image", label: "Foto", aspect: 4 / 5 },
              { key: "keterangan", type: "text", label: "Keterangan", max: 40 },
              { key: "tanggal", type: "text", label: "Tanggal/tempat", max: 30 },
            ],
          },
          { key: "penutup", type: "textarea", label: "Catatan halaman terakhir", max: 280, rows: 3 },
        ],
      },
      {
        id: "peta",
        label: "Peta kenangan",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 50 },
          {
            key: "titik",
            type: "list",
            label: "Tempat",
            itemLabel: "Tempat",
            min: 1,
            max: 6,
            item: [
              { key: "nama", type: "text", label: "Nama tempat", max: 30 },
              { key: "waktu", type: "text", label: "Waktu", max: 30 },
              { key: "cerita", type: "text", label: "Cerita singkat", max: 160 },
              { key: "gambar", type: "image", label: "Foto di tempat ini", aspect: 4 / 5, help: "Tampil sebagai polaroid melayang di atas pin peta." },
            ],
          },
        ],
      },
      {
        id: "penutup",
        label: "Penutup",
        toggleable: false,
        fields: [
          { key: "pesan", type: "textarea", label: "Pesan penutup", max: 300, rows: 3 },
          { key: "ttd", type: "text", label: "Tanda tangan", max: 40 },
        ],
      },
    ],
  },
  sample: {
    theme: { palette: "angkasa", font: "kapur", music: null, spotify: null },
    sections: {
      pembuka: { visible: true, untuk: "Nadia", dari: "Dimas", salam: "Ada sesuatu di langit malam ini…" },
      rasi: { visible: true, judul: "Rasi Cinta", kalimat: "Aku sayang kamu sampai bulan dan kembali" },
      adegan: {
        visible: true,
        slide: [
          { teks: "Di antara jutaan bintang, aku menemukanmu", ilustrasi: "bintang", suasana: "malam" },
          { teks: "Tanganmu selalu jadi tempat pulang", ilustrasi: "tangan", suasana: "ungu" },
          { teks: "Hatiku menyala setiap kamu tersenyum", ilustrasi: "hati", suasana: "senja" },
          { teks: "Berdua di bawah bulan, dunia terasa diam", ilustrasi: "bulan", suasana: "mawar" },
          { teks: "Cepat atau lambat, semua waktu ingin kuhabiskan denganmu", ilustrasi: "jampasir", suasana: "hutan" },
        ],
      },
      buku: {
        visible: true,
        sampul: "untukmu",
        subjudul: "sepucuk surat cinta",
        pembuka: "Buku kecil ini berisi potongan hari-hari kita. Balik pelan-pelan, ya.",
        halaman: [
          { gambar: "", keterangan: "Kencan pertama", tanggal: "Jan 2025" },
          { gambar: "", keterangan: "Senja di pantai", tanggal: "Mar 2025" },
          { gambar: "", keterangan: "Hujan & payung", tanggal: "Mei 2025" },
          { gambar: "", keterangan: "Ulang tahunmu", tanggal: "Agu 2025" },
          { gambar: "", keterangan: "Jalan pagi", tanggal: "Okt 2025" },
          { gambar: "", keterangan: "Malam tahun baru", tanggal: "Des 2025" },
        ],
        penutup: "Halaman berikutnya masih kosong. Kita isi bersama, ya?",
      },
      peta: {
        visible: true,
        judul: "Tempat-tempat kita",
        titik: [
          { gambar: "", nama: "Kafe Sudut", waktu: "Januari 2025", cerita: "Pertama kali ngobrol sampai lupa waktu." },
          { gambar: "", nama: "Pantai Selatan", waktu: "Maret 2025", cerita: "Senja paling oranye yang pernah kulihat." },
          { gambar: "", nama: "Taman Kota", waktu: "Mei 2025", cerita: "Hujan turun, payungnya cuma satu." },
          { gambar: "", nama: "Rumah", waktu: "Sekarang", cerita: "Di mana pun kamu ada, di situ rumah." },
        ],
      },
      penutup: { visible: true, pesan: "Terima kasih sudah jadi bintang paling terang di langitku.", ttd: "Dimas" },
    },
  },
};
