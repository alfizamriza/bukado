import type { TemplateDefinition } from "../types";

type Spec = Omit<TemplateDefinition, "Component" | "Thumbnail">;

/*
 * Benang Restu — undangan pernikahan bermotif tenun.
 * Sampul berupa dua daun pintu kain yang diikat pita; tamu menarik pita untuk
 * membuka undangan. Seutas benang menyambung tiap bagian dan "terjahit"
 * saat digulir. Di layar lebar: panel mempelai menempel di kiri, isi di kanan.
 */
export const benangRestuSpec: Spec = {
  key: "benang-restu",
  name: "Benang Restu",
  music: true,
  theme: {
    palettes: [
      { id: "gading", label: "Gading & Marun", colors: { bg: "#F6EFE3", surface: "#FFFBF4", primary: "#6E2433", accent: "#B8893B", text: "#2E1F1B", muted: "#7A665C" } },
      { id: "zamrud", label: "Zamrud & Kuningan", colors: { bg: "#0F2E28", surface: "#173D35", primary: "#E7C98A", accent: "#D98C6B", text: "#F3EBDD", muted: "#AFBDB2" } },
      { id: "jambu", label: "Jambu & Plum", colors: { bg: "#FBF0EE", surface: "#FFFFFF", primary: "#7A3B5E", accent: "#D9897F", text: "#3A2330", muted: "#85707C" } },
    ],
    fonts: [
      { id: "anggun", label: "Anggun", heading: "playfair", body: "outfit" },
      { id: "tulisan", label: "Tulisan tangan", heading: "greatVibes", body: "outfit" },
      { id: "klasik", label: "Klasik", heading: "lora", body: "lora" },
    ],
  },
  schema: {
    sections: [
      {
        id: "sampul",
        label: "Sampul",
        description: "Pintu kain berpita yang dibuka tamu. Nama & tanggal juga tampil di panel samping (layar lebar).",
        toggleable: false,
        fields: [
          { key: "judul", type: "text", label: "Judul kecil", max: 40, placeholder: "Undangan Pernikahan" },
          { key: "namaSatu", type: "text", label: "Nama panggilan mempelai 1", required: true, max: 24 },
          { key: "namaDua", type: "text", label: "Nama panggilan mempelai 2", required: true, max: 24 },
          { key: "tanggal", type: "date", label: "Tanggal pernikahan", required: true },
          { key: "kota", type: "text", label: "Kota", max: 40, placeholder: "Yogyakarta" },
          { key: "foto", type: "image", label: "Foto pasangan", aspect: 4 / 5 },
          { key: "sapaan", type: "text", label: "Sapaan tamu", help: "Tampil di sampul, mis. \"Kepada Bapak/Ibu/Saudara/i\".", max: 60 },
        ],
      },
      {
        id: "pembuka",
        label: "Salam & doa",
        toggleable: true,
        fields: [
          { key: "salam", type: "text", label: "Salam", max: 80 },
          { key: "pengantar", type: "textarea", label: "Kalimat pengantar", max: 400, rows: 3 },
          { key: "kutipan", type: "textarea", label: "Kutipan / doa", max: 400, rows: 3 },
          { key: "sumber", type: "text", label: "Sumber kutipan", max: 60 },
        ],
      },
      {
        id: "mempelai",
        label: "Mempelai",
        toggleable: true,
        fields: [
          { key: "namaLengkapSatu", type: "text", label: "Nama lengkap mempelai 1", max: 80 },
          { key: "orangTuaSatu", type: "text", label: "Putra/putri dari", max: 120 },
          { key: "instagramSatu", type: "text", label: "Instagram mempelai 1", max: 31, placeholder: "namaakun", pattern: "^@?[A-Za-z0-9._]{1,30}$", patternMessage: "Isi nama akun Instagram saja, tanpa link." },
          { key: "fotoSatu", type: "image", label: "Foto mempelai 1", aspect: 3 / 4 },
          { key: "namaLengkapDua", type: "text", label: "Nama lengkap mempelai 2", max: 80 },
          { key: "orangTuaDua", type: "text", label: "Putra/putri dari", max: 120 },
          { key: "instagramDua", type: "text", label: "Instagram mempelai 2", max: 31, placeholder: "namaakun", pattern: "^@?[A-Za-z0-9._]{1,30}$", patternMessage: "Isi nama akun Instagram saja, tanpa link." },
          { key: "fotoDua", type: "image", label: "Foto mempelai 2", aspect: 3 / 4 },
        ],
      },
      {
        id: "hitungMundur",
        label: "Kalender & hitung mundur",
        description: "Kalender bulan pernikahan dengan tanggalnya dilingkari, lalu hitung mundur.",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 60 },
          { key: "target", type: "datetime", label: "Menuju tanggal & jam (WIB)", required: true },
        ],
      },
      {
        id: "acara",
        label: "Rangkaian acara",
        description: "Tiap acara punya tombol \"Simpan ke kalender\" untuk tamu.",
        toggleable: true,
        fields: [
          {
            key: "daftar",
            type: "list",
            label: "Daftar acara",
            itemLabel: "Acara",
            min: 1,
            max: 6,
            item: [
              { key: "nama", type: "text", label: "Nama acara", required: true, max: 40 },
              { key: "tanggal", type: "date", label: "Tanggal", required: true },
              { key: "mulai", type: "time", label: "Mulai" },
              { key: "selesai", type: "time", label: "Selesai" },
              { key: "tempat", type: "text", label: "Tempat", max: 80 },
              { key: "keterangan", type: "textarea", label: "Keterangan singkat", max: 200, rows: 2 },
            ],
          },
        ],
      },
      {
        id: "lokasi",
        label: "Lokasi",
        toggleable: true,
        fields: [
          { key: "nama", type: "text", label: "Nama tempat", max: 80 },
          { key: "alamat", type: "textarea", label: "Alamat", max: 300, rows: 2 },
          { key: "titik", type: "coords", label: "Titik peta", help: "Tempel koordinat atau link Google Maps yang memuat koordinat. Peta kecil tampil di undangan." },
          { key: "peta", type: "url", label: "Link petunjuk arah", placeholder: "https://maps.app.goo.gl/..." },
        ],
      },
      {
        id: "pedoman",
        label: "Pedoman tamu",
        description: "Warna busana dan catatan kecil untuk tamu (parkir, waktu salat, dsb.).",
        toggleable: true,
        fields: [
          { key: "busana", type: "textarea", label: "Saran busana", max: 200, rows: 2 },
          {
            key: "warna",
            type: "list",
            label: "Warna busana",
            itemLabel: "Warna",
            max: 5,
            item: [
              { key: "warna", type: "color", label: "Warna", required: true },
              { key: "nama", type: "text", label: "Nama warna", max: 20 },
            ],
          },
          {
            key: "catatan",
            type: "list",
            label: "Catatan",
            itemLabel: "Catatan",
            max: 5,
            item: [
              {
                key: "ikon",
                type: "select",
                label: "Ikon",
                options: [
                  { value: "jam", label: "Jam" },
                  { value: "parkir", label: "Parkir" },
                  { value: "kamera", label: "Kamera" },
                  { value: "anak", label: "Anak" },
                  { value: "hati", label: "Hati" },
                ],
              },
              { key: "judul", type: "text", label: "Judul", required: true, max: 30 },
              { key: "isi", type: "textarea", label: "Isi", max: 200, rows: 2 },
            ],
          },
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
            max: 10,
            item: [
              { key: "gambar", type: "image", label: "Foto", aspect: 4 / 5 },
              { key: "keterangan", type: "text", label: "Keterangan", max: 60 },
            ],
          },
        ],
      },
      {
        id: "rsvp",
        label: "Konfirmasi kehadiran",
        description: "Tamu mengisi nama, kehadiran, dan ucapan; pesannya terkirim lewat WhatsApp ke nomor Anda.",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 60 },
          { key: "pesan", type: "textarea", label: "Pesan", max: 200, rows: 2 },
          {
            key: "whatsapp",
            type: "text",
            label: "Nomor WhatsApp penerima",
            required: true,
            inputMode: "numeric",
            placeholder: "6281234567890",
            pattern: "^(\\+?62|0)8\\d{7,12}$",
            patternMessage: "Isi nomor WhatsApp Indonesia, mis. 081234567890.",
          },
          { key: "batas", type: "date", label: "Batas konfirmasi" },
        ],
      },
      {
        id: "hadiah",
        label: "Tanda kasih",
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
          { key: "alamatKado", type: "textarea", label: "Alamat kirim kado", max: 300, rows: 2 },
        ],
      },
      {
        id: "penutup",
        label: "Penutup",
        toggleable: true,
        fields: [
          { key: "pesan", type: "textarea", label: "Pesan penutup", max: 500, rows: 3 },
          { key: "tandaTangan", type: "text", label: "Kami yang berbahagia", max: 80 },
          { key: "tagar", type: "text", label: "Tagar", max: 40, placeholder: "#ArsyaKiranaMenenun" },
        ],
      },
    ],
  },
  sample: {
    theme: { palette: "gading", font: "anggun", music: null, spotify: null },
    sections: {
      sampul: {
        visible: true,
        judul: "Undangan Pernikahan",
        namaSatu: "Arsya",
        namaDua: "Kirana",
        tanggal: "2027-09-18",
        kota: "Yogyakarta",
        foto: "",
        sapaan: "Kepada Bapak/Ibu/Saudara/i",
      },
      pembuka: {
        visible: true,
        salam: "Assalamu'alaikum warahmatullahi wabarakatuh",
        pengantar:
          "Dua helai benang yang berbeda warna, ditenun perlahan oleh waktu dan doa. Dengan memohon rida-Nya, kami mengundang Anda menjadi saksi simpul pertama kami.",
        kutipan: "Mereka adalah pakaian bagimu, dan kamu adalah pakaian bagi mereka.",
        sumber: "QS. Al-Baqarah: 187",
      },
      mempelai: {
        visible: true,
        namaLengkapSatu: "Arsya Mahendra Putra",
        orangTuaSatu: "Putra kedua dari Bapak Suryo Atmojo & Ibu Wening Rahayu",
        instagramSatu: "",
        fotoSatu: "",
        namaLengkapDua: "Kirana Laksmi Dewi",
        orangTuaDua: "Putri sulung dari Bapak Bagus Prakoso & Ibu Sekar Arum",
        instagramDua: "",
        fotoDua: "",
      },
      hitungMundur: { visible: true, judul: "Hari yang kami tandai", target: "2027-09-18T08:00" },
      acara: {
        visible: true,
        daftar: [
          { nama: "Siraman", tanggal: "2027-09-17", mulai: "09:00", selesai: "11:00", tempat: "Kediaman mempelai putri", keterangan: "Khusus keluarga inti." },
          { nama: "Akad Nikah", tanggal: "2027-09-18", mulai: "08:00", selesai: "10:00", tempat: "Pendopo Sekar Kedhaton", keterangan: "" },
          { nama: "Resepsi", tanggal: "2027-09-18", mulai: "11:00", selesai: "14:00", tempat: "Pendopo Sekar Kedhaton", keterangan: "Ramah tamah & foto bersama." },
        ],
      },
      lokasi: {
        visible: true,
        nama: "Pendopo Sekar Kedhaton",
        alamat: "Jl. Contoh Kampung No. 8, Kotagede, Yogyakarta",
        titik: "-7.82865,110.40052",
        peta: "https://maps.google.com/?q=-7.82865,110.40052",
      },
      pedoman: {
        visible: true,
        busana: "Batik atau kain tenun dengan nuansa hangat. Silakan padukan dengan warna di bawah ini.",
        warna: [
          { warna: "#6E2433", nama: "Marun" },
          { warna: "#B8893B", nama: "Kunyit" },
          { warna: "#E8D9C0", nama: "Gading" },
        ],
        catatan: [
          { ikon: "jam", judul: "Datang lebih awal", isi: "Akad dimulai tepat waktu; mohon hadir 15 menit sebelumnya." },
          { ikon: "parkir", judul: "Parkir", isi: "Tersedia di halaman timur pendopo, ikuti arahan petugas." },
          { ikon: "kamera", judul: "Abadikan", isi: "Bagikan foto Anda dengan tagar kami di penutup undangan." },
        ],
      },
      galeri: {
        visible: true,
        foto: [
          { gambar: "", keterangan: "Pasar buku, 2022" },
          { gambar: "", keterangan: "Hujan di Malioboro" },
          { gambar: "", keterangan: "Lamaran" },
          { gambar: "", keterangan: "Belajar menenun" },
          { gambar: "", keterangan: "Senja di Parangtritis" },
        ],
      },
      rsvp: {
        visible: true,
        judul: "Akankah Anda datang?",
        pesan: "Mohon kabari kami agar setiap kursi dan hidangan siap menyambut Anda.",
        whatsapp: "6281200000000",
        batas: "2027-09-10",
      },
      hadiah: {
        visible: true,
        pesan: "Kehadiran dan doa Anda sudah lebih dari cukup. Bila ingin menitipkan tanda kasih, dapat melalui:",
        rekening: [
          { bank: "Bank Contoh", nomor: "0123456789", atasNama: "Arsya Mahendra Putra" },
          { bank: "Dompet Contoh", nomor: "081200000000", atasNama: "Kirana Laksmi Dewi" },
        ],
        alamatKado: "Jl. Contoh Kampung No. 8, Kotagede, Yogyakarta 55172",
      },
      penutup: {
        visible: true,
        pesan:
          "Terima kasih telah menjadi bagian dari kisah kami. Kehadiran dan doa restu Anda adalah benang terkuat dalam simpul yang kami ikat hari ini.",
        tandaTangan: "Arsya & Kirana",
        tagar: "#ArsyaKiranaMenenun",
      },
    },
  },
};
