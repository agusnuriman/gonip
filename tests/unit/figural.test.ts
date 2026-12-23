import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { QuestionFile } from "@/lib/exam/question";

const CONTENT_DIR = path.resolve(process.cwd(), "content/questions");

function load(name: string): QuestionFile {
  return JSON.parse(
    readFileSync(path.join(CONTENT_DIR, name), "utf8"),
  ) as QuestionFile;
}

/** Hitung titik per kelompok <g> pada sebuah SVG. */
function groupCounts(svg: string): number[] {
  return [...svg.matchAll(/<g>([\s\S]*?)<\/g>/g)].map(
    (match) => (match[1]!.match(/<circle/g) ?? []).length,
  );
}

type Rule = (stemCounts: number[]) => number;

const RULES: Record<string, Rule> = {
  // Serial: selisih tetap antar langkah, cari langkah berikutnya.
  "Figural Serial": (counts) => {
    const delta = counts[1]! - counts[0]!;
    for (let i = 1; i < counts.length; i++) {
      expect(counts[i]! - counts[i - 1]!, "selisih serial harus tetap").toBe(
        delta,
      );
    }
    return counts[counts.length - 1]! + delta;
  },
  // Analogi: A : B :: C : ? dengan selisih (B − A) diterapkan ke C.
  "Figural Analogi": (counts) => {
    expect(counts.length).toBe(3);
    return counts[2]! + (counts[1]! - counts[0]!);
  },
  // Matriks: suku berikutnya = jumlah dua suku terakhir.
  "Figural Matriks": (counts) =>
    counts[counts.length - 1]! + counts[counts.length - 2]!,
};

function verify(file: QuestionFile) {
  const rule = RULES[file.topic];
  expect(rule, `aturan untuk topik ${file.topic}`).toBeDefined();
  for (const question of file.questions) {
    const stemCounts = groupCounts(question.figureSvg!);
    const expected = rule(stemCounts);
    const optionCounts = question.options.map(
      (option) => groupCounts(option.figureSvg!)[0]!,
    );

    // Tepat satu opsi memenuhi aturan, dan opsinya berbeda semua.
    expect(
      new Set(optionCounts).size,
      `${question.slug}: jumlah titik opsi harus unik`,
    ).toBe(5);
    const matching = optionCounts.filter((count) => count === expected);
    expect(
      matching.length,
      `${question.slug}: tepat satu opsi = ${expected} titik`,
    ).toBe(1);

    // Opsi yang memenuhi aturan harus yang berpoin 5; sisanya 0.
    const matchIndex = optionCounts.indexOf(expected);
    question.options.forEach((option, index) => {
      expect(option.points, `${question.slug} opsi ${option.key}`).toBe(
        index === matchIndex ? 5 : 0,
      );
    });
  }
}

describe("TIU Figural hasil generator: hanya satu opsi memenuhi aturan", () => {
  it("Figural Serial (3 soal)", () => {
    const file = load("tiu-figural-serial.json");
    expect(file.questions.length).toBe(3);
    verify(file);
  });

  it("Figural Analogi (3 soal)", () => {
    const file = load("tiu-figural-analogi.json");
    expect(file.questions.length).toBe(3);
    verify(file);
  });

  it("Figural Matriks (3 soal)", () => {
    const file = load("tiu-figural-matriks.json");
    expect(file.questions.length).toBe(3);
    verify(file);
  });
});
