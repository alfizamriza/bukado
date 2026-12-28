import { describe, expect, it } from "vitest";
import { moveItem, reorderSchema } from "@/lib/admin/reorder";

describe("moveItem", () => {
  it("memindahkan ke bawah", () => expect(moveItem(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]));
  it("memindahkan ke atas", () => expect(moveItem(["a", "b", "c", "d"], 3, 1)).toEqual(["a", "d", "b", "c"]));
  it("indeks sama atau di luar batas: tidak berubah", () => {
    expect(moveItem(["a", "b"], 1, 1)).toEqual(["a", "b"]);
    expect(moveItem(["a", "b"], 0, 5)).toEqual(["a", "b"]);
    expect(moveItem(["a", "b"], -1, 0)).toEqual(["a", "b"]);
  });
  it("tidak mengubah array asli", () => {
    const src = ["a", "b", "c"];
    moveItem(src, 0, 2);
    expect(src).toEqual(["a", "b", "c"]);
  });
});

describe("reorderSchema", () => {
  const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  it("menerima tabel yang diizinkan + daftar UUID unik", () => {
    expect(reorderSchema.safeParse({ table: "packages", ids: [id(1), id(2)] }).success).toBe(true);
  });
  it("menolak tabel lain", () => expect(reorderSchema.safeParse({ table: "orders", ids: [id(1)] }).success).toBe(false));
  it("menolak id bukan UUID / duplikat / kosong", () => {
    expect(reorderSchema.safeParse({ table: "packages", ids: ["x"] }).success).toBe(false);
    expect(reorderSchema.safeParse({ table: "packages", ids: [id(1), id(1)] }).success).toBe(false);
    expect(reorderSchema.safeParse({ table: "packages", ids: [] }).success).toBe(false);
  });
});
