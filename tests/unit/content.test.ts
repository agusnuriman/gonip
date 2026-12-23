import { describe, expect, it } from "vitest";
import { loadQuestionFiles } from "@/lib/exam/content";
import type { QuestionFile } from "@/lib/exam/question";
import { BLUEPRINT } from "@/lib/exam/rules";

const files = loadQuestionFiles().map(({ paket, file, data }) => ({ ...data, paket, file: `${paket}/${file}` }));
const PAKET = [...new Set(files.map((file) => file.paket))];

type FlatQuestion = QuestionFile["questions"][number] & {
  section: QuestionFile["section"];
  topic: string;
  paket: string;
  file: string;
};

const allQuestions: FlatQuestion[] = files.flatMap((file) =>
  file.questions.map((question) => ({
    ...question,
    section: file.section,
    topic: file.topic,
    paket: file.paket,
    file: file.file,
  })),
);

/** Kunci jawaban = satu-satunya opsi berpoin 5 pada soal non-TKP. */
function correctKey(question: FlatQuestion): string {
  const keyed = question.options.filter((option) => option.points === 5);
  return keyed.length === 1 ? keyed[0]!.key : "?";
}

describe("paket soal content/questions", () => {
  it("ada paket-1 dan setiap folder bernama paket-N", () => {
    expect(PAKET).toContain("paket-1");
    for (const paket of PAKET) expect(paket).toMatch(/^paket-[1-9]\d*$/);
  });

  it.each(PAKET)("%s: satu berkas per topik BLUEPRINT dengan jumlah soal yang tepat", (paket) => {
    const milik = files.filter((file) => file.paket === paket);
    expect(milik).toHaveLength(BLUEPRINT.length);
    for (const { section, topic, count } of BLUEPRINT) {
      const matching = milik.filter((file) => file.section === section && file.topic === topic);
      expect(matching, `${paket}: ${section} ${topic} harus punya tepat satu berkas`).toHaveLength(1);
      expect(matching[0]!.questions.length, `${paket}: jumlah soal ${section} ${topic}`).toBe(count);
    }
  });

  it("tidak ada berkas di luar BLUEPRINT", () => {
    for (const file of files) {
      const known = BLUEPRINT.some(
        (b) => b.section === file.section && b.topic === file.topic,
      );
      expect(
        known,
        `${file.file}: ${file.section} ${file.topic} tidak ada di BLUEPRINT`,
      ).toBe(true);
    }
  });

  it("slug unik lintas berkas", () => {
    const slugs = allQuestions.map((question) => question.slug);
    const dupes = slugs.filter((slug, index) => slugs.indexOf(slug) !== index);
    expect(dupes, `slug kembar: ${[...new Set(dupes)].join(", ")}`).toEqual([]);
  });

  it("tidak ada stem kembar", () => {
    const normalize = (text: string) =>
      text.replace(/\s+/g, " ").trim().toLowerCase();
    // Soal figural boleh memakai kalimat yang sama asalkan gambarnya berbeda.
    const stems = allQuestions.map((question) => normalize(question.stem) + (question.figureSvg ?? ""));
    const dupes = stems.filter((stem, index) => stems.indexOf(stem) !== index);
    expect(dupes, `stem kembar: ${[...new Set(dupes)].join(" | ")}`).toEqual(
      [],
    );
  });

  it("opsi dalam satu soal tidak kembar", () => {
    for (const question of allQuestions) {
      // Perbandingan peka huruf besar/kecil: soal Bahasa Indonesia memang menguji kapitalisasi.
      const texts = question.options.map((option) =>
        option.text.replace(/\s+/g, " ").trim(),
      );
      const unique = new Set(texts);
      expect(unique.size, `${question.slug}: ada opsi kembar`).toBe(
        texts.length,
      );
    }
  });

  it("setiap soal Empat Konsensus Kebangsaan punya reference", () => {
    const konsensus = allQuestions.filter(
      (question) => question.topic === "Empat Konsensus Kebangsaan",
    );
    expect(konsensus.length).toBeGreaterThan(0);
    for (const question of konsensus) {
      expect(
        question.reference?.trim(),
        `${question.slug}: reference wajib diisi`,
      ).toBeTruthy();
    }
  });

  it("setiap soal TWK di paket baru punya reference, kecuali Bahasa Indonesia", () => {
    const wajib = allQuestions.filter(
      (q) => q.section === "TWK" && q.topic !== "Bahasa Indonesia" && q.paket !== "paket-1",
    );
    for (const q of wajib) expect(q.reference?.trim(), `${q.slug}: reference wajib diisi`).toBeTruthy();
  });

  it.each(PAKET)("%s: posisi kunci TWK dan TIU tersebar, tidak ada huruf melebihi 35 persen", (paket) => {
    const scored = allQuestions.filter((q) => q.paket === paket && q.section !== "TKP");
    expect(scored.length).toBe(65);
    const limit = Math.ceil(scored.length * 0.35);
    for (const key of ["A", "B", "C", "D", "E"]) {
      const count = scored.filter((q) => correctKey(q) === key).length;
      expect(count, `kunci ${key} dipakai ${count} kali, batas ${limit}`).toBeLessThanOrEqual(limit);
    }
  });

  // Paket-1 ditulis sebelum aturan ini ada, jadi belum diperiksa.
  it.each(PAKET.filter((p) => p !== "paket-1"))("%s: jawaban terbaik tidak bisa ditebak dari panjangnya", (paket) => {
    const naratif = allQuestions.filter((q) => q.paket === paket && q.section !== "TIU");
    const terpanjang = naratif.filter((q) => {
      const kunci = q.options.find((o) => o.points === 5)!;
      return q.options.every((o) => o === kunci || o.text.length < kunci.text.length);
    });
    expect(terpanjang.length / naratif.length).toBeLessThanOrEqual(0.4);
  });
});
