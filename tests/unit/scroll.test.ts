import { expect, it } from "vitest";
import { scrollDuration } from "@/lib/scroll";

it("jarak pendek tetap terasa halus, tidak terlalu cepat", () => {
  expect(scrollDuration(50)).toBe(0.45);
});

it("jarak sangat jauh dibatasi supaya tidak menunggu lama", () => {
  expect(scrollDuration(50_000)).toBe(1.2);
});

it("makin jauh makin lama, tanpa melewati batas", () => {
  const values = [300, 1000, 2000, 4000].map(scrollDuration);
  values.forEach((v, i) => {
    expect(v).toBeGreaterThanOrEqual(0.45);
    expect(v).toBeLessThanOrEqual(1.2);
    if (i) expect(v).toBeGreaterThan(values[i - 1]!);
  });
});

it("arah gulir tidak memengaruhi durasi", () => {
  expect(scrollDuration(-1500)).toBe(scrollDuration(1500));
});
