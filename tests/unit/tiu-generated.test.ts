import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { QuestionFile } from "@/lib/exam/question";

const CONTENT_DIR = path.resolve(process.cwd(), "content/questions/paket-1");

function load(name: string): QuestionFile {
  return JSON.parse(
    readFileSync(path.join(CONTENT_DIR, name), "utf8"),
  ) as QuestionFile;
}

/** Kunci = opsi tunggal berpoin 5. Tes ini menurunkan jawaban benar secara terpisah dari generator. */
function keyedText(file: QuestionFile, slug: string): string {
  const question = file.questions.find((q) => q.slug === slug);
  expect(question, `soal ${slug} tidak ditemukan`).toBeDefined();
  const keyed = question!.options.filter((option) => option.points === 5);
  expect(keyed.length, `${slug}: harus tepat satu opsi berpoin 5`).toBe(1);
  return keyed[0]!.text;
}

// Jawaban diharapkan dihitung manual, independen dari scripts/generate-tiu.ts.
const BERHITUNG: Record<string, string> = {
  "tiu-berhitung-1": String(0.75 * 8 - 2), // 4
  "tiu-berhitung-2": String((15 / 100) * 240), // 36
  "tiu-berhitung-3": String(2 ** 5 - 3 ** 3), // 5
  "tiu-berhitung-4": String(120 / 6 + 4 * 3), // 32
};

const DERET: Record<string, string> = {
  "tiu-deret-1": "32", // ×2
  "tiu-deret-2": "38", // selisih +3,+5,+7,+9,+11
  "tiu-deret-3": "50", // selisih −5,−10,−15,−20
  "tiu-deret-4": "13", // Fibonacci 5+8
};

const PERBANDINGAN: Record<string, string> = {
  "tiu-perbandingan-1": "P lebih besar daripada Q", // 20 vs 18
  "tiu-perbandingan-2": "P sama dengan Q", // 15 vs 15
  "tiu-perbandingan-3": "P < R < Q", // tiga data: 21, 22, 24
};

describe("TIU numerik hasil generator", () => {
  const berhitung = load("tiu-berhitung.json");
  const deret = load("tiu-deret-angka.json");
  const perbandingan = load("tiu-perbandingan-kuantitatif.json");

  it("Berhitung: 4 soal, kunci cocok dengan hitungan terpisah", () => {
    expect(berhitung.questions.length).toBe(4);
    for (const [slug, expected] of Object.entries(BERHITUNG)) {
      expect(keyedText(berhitung, slug), slug).toBe(expected);
    }
  });

  it("Deret Angka: 4 soal, suku berikutnya cocok", () => {
    expect(deret.questions.length).toBe(4);
    for (const [slug, expected] of Object.entries(DERET)) {
      expect(keyedText(deret, slug), slug).toBe(expected);
    }
  });

  it("Perbandingan Kuantitatif: 3 soal, hubungan P dan Q cocok", () => {
    expect(perbandingan.questions.length).toBe(3);
    for (const [slug, expected] of Object.entries(PERBANDINGAN)) {
      expect(keyedText(perbandingan, slug), slug).toBe(expected);
    }
  });
});
