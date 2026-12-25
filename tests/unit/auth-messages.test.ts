import { describe, expect, it } from "vitest";
import { authErrorMessage } from "@/lib/auth-messages";

describe("authErrorMessage", () => {
  it("menerjemahkan error umum Supabase", () => {
    expect(authErrorMessage("Invalid login credentials")).toBe("Email atau kata sandi salah.");
    expect(authErrorMessage("Email not confirmed")).toMatch(/belum dikonfirmasi/);
    expect(authErrorMessage("User already registered")).toMatch(/sudah terdaftar/);
    expect(authErrorMessage("Email rate limit exceeded")).toMatch(/Terlalu banyak/);
    expect(authErrorMessage("TypeError: fetch failed")).toMatch(/Tidak bisa terhubung/);
  });

  it("tidak membocorkan pesan teknis yang tidak dikenal", () => {
    expect(authErrorMessage("duplicate key value violates unique constraint")).toBe("Terjadi kesalahan. Coba lagi.");
    expect(authErrorMessage(undefined)).toBe("Terjadi kesalahan. Coba lagi.");
  });
});
