import { describe, expect, it } from "vitest";
import { fitInside } from "@/lib/image-compress";

describe("fitInside", () => {
  it("mengecilkan potret besar ke batas tinggi", () => expect(fitInside(3000, 4000, 1200, 1600)).toEqual({ width: 1200, height: 1600 }));
  it("mengecilkan lanskap ke batas lebar, rasio tetap", () => expect(fitInside(4000, 2000, 1200, 1600)).toEqual({ width: 1200, height: 600 }));
  it("tidak memperbesar gambar kecil", () => expect(fitInside(800, 600, 1200, 1600)).toEqual({ width: 800, height: 600 }));
  it("minimal 1 piksel", () => expect(fitInside(10000, 1, 1200, 1600)).toEqual({ width: 1200, height: 1 }));
});
