import { SPOTIFY_LINK_PATTERN } from "@/lib/spotify";
import type { TemplateDefinition } from "../types";

type Spec = Omit<TemplateDefinition, "Component" | "Thumbnail">;

const LINK_MESSAGE = "Tempel link playlist, album, atau lagu dari open.spotify.com.";

/*
 * Kebun Bunga — taman 3D yang ditelusuri dengan menggulir layar.
 * Pembuka: taman berbentuk hati dari atas. Lalu kamera turun ke sela-sela bunga
 * dan bertemu surat, buket, polaroid, rekaman suara, dan playlist. Penutup:
 * kelopak beterbangan dan membentuk foto berdua.
 */
export const kebunBungaSpec: Spec = {
  key: "kebun-bunga",
  name: "Kebun Bunga",
  music: true,
  theme: {
    palettes: [
      { id: "senja", label: "Senja merah muda", colors: { bg: "#FFF6EE", surface: "#FFF3F5", primary: "#9B2C4E", accent: "#E4688A", text: "#43222F", muted: "#8A6270" } },
      { id: "pagi", label: "Pagi biru", colors: { bg: "#FBFAF1", surface: "#F1F7FF", primary: "#2F5E93", accent: "#4F83D6", text: "#1F3247", muted: "#5B7187" } },
      { id: "lembayung", label: "Lembayung", colors: { bg: "#FBF3FA", surface: "#F7F0FF", primary: "#653C94", accent: "#9565C6", text: "#33224A", muted: "#75648C" } },
    ],
    fonts: [
      { id: "romantis", label: "Romantis", heading: "playfair", body: "lora" },
      { id: "kaligrafi", label: "Kaligrafi", heading: "greatVibes", body: "lora" },
      { id: "santai", label: "Santai", heading: "caveat", body: "nunito" },
    ],
  },
  schema: {
    sections: [
      {
        id: "pembuka",
        label: "Pembuka",
        description: "Taman bunga berbentuk hati dilihat dari atas.",
        toggleable: false,
        fields: [
          { key: "untuk", type: "text", label: "Untuk", required: true, max: 30 },
          { key: "dari", type: "text", label: "Dari", max: 30 },
          { key: "kalimat", type: "text", label: "Kalimat kecil", max: 60, placeholder: "ada kebun yang tumbuh untukmu" },
        ],
      },
      {
        id: "surat",
        label: "Surat",
        description: "Amplop di antara bunga. Saat dibuka, isinya tertulis huruf demi huruf.",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 40, placeholder: "Surat untukmu" },
          { key: "isi", type: "textarea", label: "Isi surat", required: true, max: 2500, rows: 9 },
          { key: "ttd", type: "text", label: "Penutup surat", max: 40, placeholder: "Sayang selalu, Raka" },
        ],
      },
      {
        id: "buket",
        label: "Buket bunga",
        description: "Pilih buket yang sudah jadi, atau rangkai sendiri dari daftar bunga di bawah.",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 40, placeholder: "Buket untukmu" },
          {
            key: "pilihan",
            type: "select",
            label: "Buket",
            required: true,
            options: [
              { value: "manis", label: "Manis: peony, kosmos, dan bunga putih" },
              { value: "hangat", label: "Hangat: poppy, bunga kuning, dan daisy" },
              { value: "teduh", label: "Teduh: bunga biru, lavender, dan daisy" },
              { value: "rangkai", label: "Rangkai sendiri" },
            ],
          },
          {
            key: "tangkai",
            type: "list",
            label: "Rangkaianmu",
            itemLabel: "Bunga",
            max: 8,
            item: [
              {
                key: "bunga",
                type: "select",
                label: "Jenis bunga",
                required: true,
                options: [
                  { value: "peony", label: "Peony" },
                  { value: "poppy", label: "Poppy" },
                  { value: "daisy", label: "Daisy" },
                  { value: "kosmos", label: "Kosmos" },
                  { value: "kuning", label: "Buttercup" },
                  { value: "biru", label: "Forget-me-not" },
                  { value: "putih", label: "Melati" },
                  { value: "lavender", label: "Lavender" },
                ],
              },
              {
                key: "jumlah",
                type: "select",
                label: "Jumlah tangkai",
                required: true,
                options: [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) })),
              },
            ],
          },
          {
            key: "pita",
            type: "select",
            label: "Warna pita",
            required: true,
            options: [
              { value: "ungu", label: "Ungu" },
              { value: "merahmuda", label: "Merah muda" },
              { value: "merah", label: "Merah" },
              { value: "biru", label: "Biru" },
              { value: "krem", label: "Krem" },
            ],
          },
          { key: "kartu", type: "textarea", label: "Tulisan di kartu buket", max: 200, rows: 2 },
        ],
      },
      {
        id: "foto",
        label: "Polaroid & foto",
        description: "Foto pertama menjadi polaroid di kebun. Saat diketuk, semua foto berputar mengelilingi taman.",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 40, placeholder: "Foto kita" },
          {
            key: "daftar",
            type: "list",
            label: "Foto",
            itemLabel: "Foto",
            min: 1,
            max: 14,
            item: [
              { key: "gambar", type: "image", label: "Foto", aspect: 4 / 5, camera: true },
              { key: "keterangan", type: "text", label: "Keterangan", max: 50 },
            ],
          },
        ],
      },
      {
        id: "suara",
        label: "Rekaman suara",
        description: "Mikrofon di antara bunga yang memutar suaramu. Dilewati bila belum ada rekaman.",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 40, placeholder: "Pesan suara dariku" },
          { key: "rekaman", type: "audio", label: "Rekaman" },
          { key: "catatan", type: "text", label: "Catatan kecil", max: 80 },
        ],
      },
      {
        id: "playlist",
        label: "Playlist",
        description: "Lagu kesukaanmu atau playlist untuknya. Isi link Spotify, daftar lagu, atau keduanya.",
        toggleable: true,
        fields: [
          { key: "judul", type: "text", label: "Judul", max: 40, placeholder: "Lagu-lagu untukmu" },
          { key: "pesan", type: "text", label: "Pesan singkat", max: 120 },
          {
            key: "link",
            type: "text",
            label: "Link Spotify",
            max: 300,
            placeholder: "https://open.spotify.com/playlist/…",
            help: "Playlist, album, atau satu lagu. Di Spotify: Bagikan → Salin link.",
            pattern: SPOTIFY_LINK_PATTERN,
            patternMessage: LINK_MESSAGE,
          },
          {
            key: "lagu",
            type: "list",
            label: "Daftar lagu",
            itemLabel: "Lagu",
            max: 10,
            item: [
              { key: "judul", type: "text", label: "Judul lagu", required: true, max: 60 },
              { key: "penyanyi", type: "text", label: "Penyanyi", max: 60 },
              { key: "link", type: "text", label: "Link Spotify (opsional)", max: 300, pattern: SPOTIFY_LINK_PATTERN, patternMessage: LINK_MESSAGE },
            ],
          },
        ],
      },
      {
        id: "penutup",
        label: "Penutup",
        description: "Kelopak beterbangan lalu membentuk foto kalian. Tanpa foto, kelopak membentuk hati.",
        toggleable: false,
        fields: [
          { key: "foto", type: "image", label: "Foto berdua", aspect: 4 / 5, camera: true, help: "Paling bagus: wajah dekat, terang, dan berada di tengah." },
          { key: "pesan", type: "text", label: "Kalimat penutup", required: true, max: 90 },
        ],
      },
    ],
  },
  sample: {
    theme: { palette: "senja", font: "romantis", music: null, spotify: null },
    sections: {
      pembuka: { visible: true, untuk: "Nadira", dari: "Raka", kalimat: "ada kebun yang tumbuh untukmu" },
      surat: {
        visible: true,
        judul: "Surat dari Raka",
        isi:
          "Nadira,\n\nKamu pernah bilang selalu lupa menyiram bunga. Jadi kubuatkan kebun yang tidak perlu kamu siram.\n\nSetiap kelopak di sini adalah satu hari bersamamu. Pagi yang kita habiskan di teras karena tidak ada yang mau pulang duluan. Piknik yang kehujanan, dan kita malah tertawa. Perjalanan jauh yang terasa sebentar karena kamu menyanyi sepanjang jalan.\n\nTerima kasih sudah tumbuh bersamaku, pelan-pelan, setiap hari.\n\nJalan terus, ya. Masih ada yang kusembunyikan di antara bunga-bunga ini.",
        ttd: "Sayang selalu, Raka",
      },
      buket: {
        visible: true,
        judul: "Buket untukmu",
        pilihan: "rangkai",
        tangkai: [
          { bunga: "peony", jumlah: "3" },
          { bunga: "poppy", jumlah: "2" },
          { bunga: "daisy", jumlah: "3" },
          { bunga: "kosmos", jumlah: "2" },
          { bunga: "lavender", jumlah: "3" },
        ],
        pita: "ungu",
        kartu: "Kupilih satu per satu, seperti aku memilihmu setiap hari.",
      },
      foto: {
        visible: true,
        judul: "Foto kita",
        daftar: [
          { gambar: "", keterangan: "Senja pertama" },
          { gambar: "", keterangan: "Pasirnya ikut pulang" },
          { gambar: "", keterangan: "Piknik sebelum hujan" },
          { gambar: "", keterangan: "Kota dari atap" },
          { gambar: "", keterangan: "Dua cangkir, satu cerita" },
        ],
      },
      suara: { visible: true, judul: "Pesan suara dari Raka", rekaman: "", catatan: "Maaf kalau sumbang." },
      playlist: {
        visible: true,
        judul: "Lagu-lagu untukmu",
        pesan: "Putar saat kamu rindu, atau saat macet.",
        link: "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M",
        lagu: [],
      },
      penutup: { visible: true, foto: "", pesan: "setiap kelopak adalah satu hari bersamamu" },
    },
  },
};
