import { expect, test } from "vitest";
import { questionFileSchema } from "@/lib/exam/question";

const file = (section: string, topic: string, points: number[], keys = "ABCDE") => ({
  section,
  topic,
  status: "draft",
  questions: [
    {
      slug: "contoh-1",
      stem: "Soal?",
      options: points.map((p, i) => ({ key: keys[i], text: `Opsi ${i}`, points: p })),
      explanation: "Karena.",
    },
  ],
});
const valid = (value: unknown) => questionFileSchema.safeParse(value).success;

test("menerima TWK, TIU, dan TKP yang benar", () => {
  expect(valid(file("TWK", "Integritas", [0, 5, 0, 0, 0]))).toBe(true);
  expect(valid(file("TIU", "Silogisme", [0, 0, 0, 0, 5]))).toBe(true);
  expect(valid(file("TKP", "Pelayanan Publik", [3, 1, 5, 2, 4]))).toBe(true);
});

test.each([
  ["dua kunci", file("TWK", "Integritas", [5, 5, 0, 0, 0])],
  ["tanpa kunci", file("TWK", "Integritas", [0, 0, 0, 0, 0])],
  ["nilai selain 0 dan 5", file("TIU", "Silogisme", [5, 1, 0, 0, 0])],
  ["poin TKP kembar", file("TKP", "Pelayanan Publik", [5, 4, 3, 2, 2])],
  ["empat opsi", file("TWK", "Integritas", [5, 0, 0, 0])],
  ["key tidak berurutan", file("TWK", "Integritas", [5, 0, 0, 0, 0], "BACDE")],
  ["topik tidak dikenal", file("TWK", "Astronomi", [5, 0, 0, 0, 0])],
  ["topik milik bagian lain", file("TWK", "Silogisme", [5, 0, 0, 0, 0])],
])("menolak %s", (_, value) => {
  expect(valid(value)).toBe(false);
});
