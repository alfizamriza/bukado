import type { TemplateDefinition } from "../types";

type Spec = Omit<TemplateDefinition, "Component" | "Thumbnail">;

export const MONTH_NAMES = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"] as const;

export const janjiTahunBaruSpec: Spec = {
  key: "janji-tahun-baru",
  name: "Janji Tahun Baru",
  music: true,
  theme: {
    palettes: [
      { id: "malam", label: "Malam zamrud", colors: { bg: "#05080d", surface: "#f4eee6", primary: "#7cf0c2", accent: "#f2c46d", text: "#f4eee6", muted: "#9fb3c9" } },
      { id: "emas", label: "Malam emas", colors: { bg: "#0b0707", surface: "#f6ecd9", primary: "#f2c46d", accent: "#ff8a5c", text: "#f6ecd9", muted: "#c9b79f" } },
    ],
    fonts: [
      { id: "modern", label: "Modern (Outfit)", heading: "outfit", body: "outfit" },
      { id: "elegan", label: "Elegan", heading: "playfair", body: "nunito" },
      { id: "tulisan", label: "Tulisan tangan", heading: "caveat", body: "nunito" },
    ],
  },
  schema: {
    sections: [
      {
        id: "pembuka",
        label: "Pembuka",
        description: "Kado dibuka dengan lorong cahaya dan kembang api, lalu ucapan tahun baru muncul.",
        toggleable: false,
        fields: [
          { key: "untuk", type: "text", label: "Untuk", required: true, max: 30 },
          { key: "dari", type: "text", label: "Dari", max: 30 },
          { key: "judul", type: "text", label: "Ucapan pembuka", max: 40, placeholder: "Happy New Year 2027" },
        ],
      },
      {
        id: "surat",
        label: "Surat & tanda tangan",
        description: "Penerima membaca suratmu lalu ikut menandatangani. Tanda tangannya tersimpan dan bisa kamu lihat di dashboard.",
        toggleable: false,
        fields: [
          { key: "isi", type: "textarea", label: "Isi surat", required: true, max: 1500, rows: 6 },
          {
            key: "pertanyaan",
            type: "text",
            label: "Pertanyaan di akhir surat",
            max: 100,
            placeholder: "Apakah kamu siap untuk melanjutkan sejarah baru berdua?",
          },
          { key: "ttd", type: "image", label: "Tanda tangan kamu", aspect: 5 / 2, draw: true, help: "Gambar tanda tanganmu dengan jari atau mouse." },
          { key: "nama", type: "text", label: "Nama di bawah tanda tangan", max: 30 },
        ],
      },
      {
        id: "moment",
        label: "Pop-up & rak buku",
        description: "Setelah tanda tangan, muncul kuil malam dengan kembang api dan pop-up ajakan melihat rak buku kenangan.",
        toggleable: false,
        fields: [
          { key: "pertanyaan", type: "text", label: "Teks pop-up", max: 60, placeholder: "Apakah kamu melihat moment kita?" },
          { key: "judul", type: "text", label: "Judul rak buku", max: 30, placeholder: "Moment kita" },
          { key: "subjudul", type: "text", label: "Subjudul rak buku", max: 50, placeholder: "Setahun kita, bulan demi bulan" },
          { key: "tahun", type: "text", label: "Tahun kenangan", max: 12, placeholder: "2026" },
        ],
      },
      {
        id: "buku",
        label: "Buku per bulan",
        description: "Satu buku untuk setiap bulan yang kamu pilih. Setiap bulan hanya bisa dipilih sekali.",
        toggleable: false,
        fields: [
          {
            key: "bulan",
            type: "list",
            label: "Bulan",
            itemLabel: "Buku",
            min: 1,
            max: 12,
            unique: "bulan",
            item: [
              { key: "bulan", type: "select", label: "Bulan", required: true, options: MONTH_NAMES.map((label, i) => ({ value: String(i + 1), label })) },
              { key: "judul", type: "text", label: "Judul", max: 40 },
              { key: "cerita", type: "textarea", label: "Cerita singkat", max: 400, rows: 3 },
              { key: "foto1", type: "image", label: "Foto 1", aspect: 4 / 5 },
              { key: "foto2", type: "image", label: "Foto 2", aspect: 4 / 5 },
              { key: "foto3", type: "image", label: "Foto 3", aspect: 4 / 5 },
            ],
          },
        ],
      },
      {
        id: "penutup",
        label: "Penutup & harapan",
        description: "Tombol penutup membuka kolom harapan 2027 untuk penerima. Harapannya tersimpan dan bisa kamu lihat di dashboard.",
        toggleable: false,
        fields: [
          { key: "tombol", type: "text", label: "Tulisan tombol", max: 40, placeholder: "Mari menjelajah 2027 bersama" },
          { key: "petunjuk", type: "text", label: "Petunjuk kolom harapan", max: 80, placeholder: "Tulis harapanmu untuk 2027" },
          { key: "penutup", type: "text", label: "Pesan setelah harapan terkirim", max: 120, placeholder: "Sampai jumpa di setiap hari 2027, bersama." },
        ],
      },
    ],
  },
  sample: {
    theme: { palette: "malam", font: "modern", music: null, spotify: null },
    sections: {
      pembuka: { visible: true, untuk: "Nadia", dari: "Dimas", judul: "Happy New Year 2027" },
      surat: {
        visible: true,
        isi: "Nadia,\n\nSetahun ini kita belajar banyak: sabar menunggu, berani bilang kangen, dan tertawa di hari yang berat. Terima kasih sudah memilih bertahan dan tumbuh bareng aku.\n\nTahun depan aku mau terus jadi rumah yang hangat buat kamu.",
        pertanyaan: "Apakah kamu siap untuk melanjutkan sejarah baru berdua?",
        ttd: "",
        nama: "Dimas",
      },
      moment: { visible: true, pertanyaan: "Apakah kamu melihat moment kita?", judul: "Moment kita", subjudul: "Setahun kita, bulan demi bulan", tahun: "2026" },
      buku: {
        visible: true,
        bulan: [
          { bulan: "1", judul: "Awal yang canggung", cerita: "Kencan pertama yang penuh salah tingkah, tapi kita pulang dengan senyum.", foto1: "", foto2: "", foto3: "" },
          { bulan: "3", judul: "Hujan di Braga", cerita: "Payung cuma satu, kita basah berdua dan malah tertawa.", foto1: "", foto2: "", foto3: "" },
          { bulan: "6", judul: "Liburan pertama", cerita: "Sunset di pantai dan janji kecil untuk selalu jujur.", foto1: "", foto2: "", foto3: "" },
          { bulan: "8", judul: "Konser kita", cerita: "Suara habis, tapi lagu itu sekarang jadi lagu kita.", foto1: "", foto2: "", foto3: "" },
          { bulan: "10", judul: "Hari yang berat", cerita: "Kamu tetap ada, bahkan saat aku sulit dimengerti.", foto1: "", foto2: "", foto3: "" },
          { bulan: "12", judul: "Menutup tahun", cerita: "Kembang api pertama yang kita tonton sambil menggenggam tangan.", foto1: "", foto2: "", foto3: "" },
        ],
      },
      penutup: {
        visible: true,
        tombol: "Mari menjelajah 2027 bersama",
        petunjuk: "Tulis harapanmu untuk 2027",
        penutup: "Sampai jumpa di setiap hari 2027, bersama.",
      },
    },
  },
};
