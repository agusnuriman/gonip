import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { QuestionFile } from "@/lib/exam/question";

const file = JSON.parse(
  readFileSync(path.resolve(process.cwd(), "content/questions/paket-1/tiu-figural-matriks.json"), "utf8"),
) as QuestionFile;

const ATTRS = ["shape", "count", "fill", "rot"] as const;
type Cell = Partial<Record<(typeof ATTRS)[number], string>>;

/** Baca atribut tiap sel <g data-cell ...> dari SVG, berurutan baris demi baris. */
function cells(svg: string): (Cell | null)[] {
  return [...svg.matchAll(/<g data-cell="1"([^>]*)>/g)].map(([, attrs]) => {
    if (attrs!.includes("data-blank")) return null;
    const cell: Cell = {};
    for (const a of ATTRS) {
      const m = new RegExp(`data-${a}="([^"]+)"`).exec(attrs!);
      if (m) cell[a] = m[1]!;
    }
    return cell;
  });
}

/**
 * Turunkan nilai sel kanan bawah dari baris 1-2 dan dua sel pertama baris 3,
 * terpisah dari generator: tetap per baris, tetap per kolom, atau tiap baris
 * memakai himpunan nilai yang sama (bujur sangkar Latin).
 */
function expectedCell(grid: (Cell | null)[]): Cell {
  const at = (r: number, c: number) => grid[r * 3 + c]!;
  const result: Cell = {};
  for (const a of ATTRS) {
    if (at(0, 0)[a] === undefined) continue;
    const row = (r: number) => [0, 1, 2].map((c) => at(r, c)[a]!);
    if (row(0).every((v) => v === row(0)[0]) && row(1).every((v) => v === row(1)[0])) {
      result[a] = at(2, 0)[a];
    } else if ([0, 1, 2].every((c) => at(0, c)[a] === at(1, c)[a])) {
      result[a] = at(0, 2)[a];
    } else {
      const set = new Set(row(0));
      expect(new Set(row(1)), `${a} harus Latin`).toEqual(set);
      result[a] = [...set].find((v) => v !== at(2, 0)[a] && v !== at(2, 1)[a]);
    }
  }
  return result;
}

describe("TIU Figural Matriks: matriks 3 × 3 bergambar", () => {
  it("berisi 3 soal", () => expect(file.questions).toHaveLength(3));

  for (const question of file.questions) {
    it(`${question.slug}: 8 sel bergambar, 1 kotak tanya, tepat satu opsi cocok`, () => {
      const grid = cells(question.figureSvg!);
      expect(grid).toHaveLength(9);
      expect(grid.slice(0, 8).every(Boolean)).toBe(true);
      expect(grid[8]).toBeNull();
      expect(Object.keys(grid[0]!).length, "minimal dua atribut berubah").toBeGreaterThanOrEqual(2);

      const want = expectedCell(grid);
      const options = question.options.map((o) => cells(o.figureSvg!)[0]!);
      const keys = options.map((o) => JSON.stringify(o));
      expect(new Set(keys).size, "opsi harus berbeda semua").toBe(5);
      const matches = options.map((o) => JSON.stringify(o) === JSON.stringify(want));
      expect(matches.filter(Boolean)).toHaveLength(1);
      question.options.forEach((option, i) => expect(option.points).toBe(matches[i] ? 5 : 0));
    });

    it(`${question.slug}: teks soal tidak membocorkan jawaban`, () => {
      expect(question.stem).not.toMatch(/\d/);
      expect(question.stem).not.toMatch(/titik/);
    });
  }
});
