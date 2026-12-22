import { describe, expect, it } from "vitest";
import { remainingMs } from "@/lib/exam/timer";

const ENDS = "2026-12-22T02:00:00.000Z";
const SERVER_NOW = "2026-12-22T01:00:00.000Z";

describe("remainingMs", () => {
  it("memakai waktu server, bukan jam perangkat", () => {
    expect(remainingMs(ENDS, SERVER_NOW, 0)).toBe(3_600_000);
    expect(remainingMs(ENDS, SERVER_NOW, 60_000)).toBe(3_540_000);
  });

  it("tidak pernah negatif", () => {
    expect(remainingMs(ENDS, SERVER_NOW, 3_600_000)).toBe(0);
    expect(remainingMs(ENDS, SERVER_NOW, 9_999_999)).toBe(0);
    expect(remainingMs(SERVER_NOW, ENDS, 0)).toBe(0);
  });

  it("sisa waktu berkurang seiring elapsedMs bertambah", () => {
    const samples = [0, 1_000, 30_000, 3_599_999].map((elapsed) =>
      remainingMs(ENDS, SERVER_NOW, elapsed),
    );
    expect(samples).toEqual([3_600_000, 3_599_000, 3_570_000, 1]);
  });
});
