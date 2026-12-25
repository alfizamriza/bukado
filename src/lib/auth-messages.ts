/** Terjemahan pesan error Supabase Auth ke Bahasa Indonesia yang ramah. */
const MESSAGES: Array<[RegExp, string]> = [
  [/invalid login credentials/i, "Email atau kata sandi salah."],
  [/email not confirmed/i, "Email belum dikonfirmasi. Cek kotak masuk email kamu."],
  [/user already registered|already been registered/i, "Email ini sudah terdaftar. Silakan masuk."],
  [/password should be at least|password is too short/i, "Kata sandi minimal 8 karakter."],
  [/weak.?password|password is known to be weak/i, "Kata sandi terlalu lemah. Gunakan kombinasi huruf, angka, dan simbol."],
  [/same.?password|should be different from the old/i, "Kata sandi baru harus berbeda dari yang lama."],
  [/rate limit|too many requests|security purposes/i, "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi."],
  [/unable to validate email|invalid email|email address .* is invalid/i, "Format email tidak valid."],
  [/signups not allowed|signup is disabled/i, "Pendaftaran sedang ditutup."],
  [/auth session missing|session.*expired|refresh token/i, "Sesi kamu berakhir. Silakan masuk lagi."],
  [/otp.*expired|token has expired|link is invalid or has expired/i, "Link sudah kedaluwarsa. Minta link baru."],
  [/fetch failed|network|ECONNREFUSED|ENOTFOUND/i, "Tidak bisa terhubung ke server. Periksa koneksi lalu coba lagi."],
];

export function authErrorMessage(message: string | null | undefined): string {
  if (!message) return "Terjadi kesalahan. Coba lagi.";
  for (const [pattern, text] of MESSAGES) {
    if (pattern.test(message)) return text;
  }
  return "Terjadi kesalahan. Coba lagi.";
}
