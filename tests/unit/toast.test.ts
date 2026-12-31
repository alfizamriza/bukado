import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dismissToast, getToasts, holdToasts, resumeToasts, toast } from "@/lib/toast";

const visible = () => getToasts().filter((t) => !t.leaving).map((t) => t.message);

describe("toast", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.runAllTimers();
    vi.useRealTimers();
  });

  it("hilang sendiri; pesan gagal tampil lebih lama", () => {
    toast("Tersimpan");
    toast("Gagal", "error");
    vi.advanceTimersByTime(4000);
    expect(getToasts().map((t) => t.message)).toEqual(["Gagal"]);
    vi.advanceTimersByTime(4000);
    expect(getToasts()).toEqual([]);
  });

  it("pesan yang sama tidak ditumpuk, waktunya diperpanjang", () => {
    toast("Tersimpan");
    vi.advanceTimersByTime(3000);
    toast("Tersimpan");
    vi.advanceTimersByTime(3000);
    expect(visible()).toEqual(["Tersimpan"]);
  });

  it("paling banyak tiga; yang terlama ditutup", () => {
    for (const m of ["a", "b", "c", "d"]) toast(m);
    expect(visible()).toEqual(["b", "c", "d"]);
  });

  it("tertahan selama mouse di atasnya", () => {
    toast("Baca saya");
    holdToasts();
    vi.advanceTimersByTime(60_000);
    expect(visible()).toEqual(["Baca saya"]);
    resumeToasts();
    vi.advanceTimersByTime(4000);
    expect(getToasts()).toEqual([]);
  });

  it("menutup dua kali aman", () => {
    toast("x");
    const id = getToasts()[0]!.id;
    dismissToast(id);
    dismissToast(id);
    vi.advanceTimersByTime(300);
    expect(getToasts()).toEqual([]);
  });
});
