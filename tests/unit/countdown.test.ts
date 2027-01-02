import { expect, it } from "vitest";
import { formatCountdown } from "@/lib/format";

it("sisa waktu ditulis jam:menit:detik", () => {
  expect([7135, 7200, 899, 59, 0].map(formatCountdown)).toEqual(["01:58:55", "02:00:00", "00:14:59", "00:00:59", "00:00:00"]);
});
