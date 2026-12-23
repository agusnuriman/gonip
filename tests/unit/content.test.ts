import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { questionFileSchema, type QuestionFile } from "@/lib/exam/question";
import { BLUEPRINT } from "@/lib/exam/rules";

const CONTENT_DIR = path.resolve(process.cwd(), "content/questions");

type Stored = QuestionFile & { file: string };

function loadFiles(): Stored[] {
  if (!existsSync(CONTENT_DIR)) return [];
  return readdirSync(CONTENT_DIR)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => {
      const raw = readFileSync(path.join(CONTENT_DIR, name), "utf8");
      const parsed = questionFileSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) {
        const issues = parsed.error.issues
          .map(
            (issue) => `${issue.path.join(".") || "(akar)"}: ${issue.message}`,
          )
          .join("; ");
        throw new Error(`Berkas ${name} tidak valid — ${issues}`);
      }
      return { ...parsed.data, file: name };
    });
}

const files = loadFiles();

type FlatQuestion = QuestionFile["questions"][number] & {
  section: QuestionFile["section"];
  topic: string;
  file: string;
};

const allQuestions: FlatQuestion[] = files.flatMap((file) =>
  file.questions.map((question) => ({
    ...question,
    section: file.section,
    topic: file.topic,
    file: file.file,
  })),
);

/** Kunci jawaban = satu-satunya opsi berpoin 5 pada soal non-TKP. */
function correctKey(question: FlatQuestion): string {
  const keyed = question.options.filter((option) => option.points === 5);
  return keyed.length === 1 ? keyed[0]!.key : "?";
}

describe("paket soal content/questions", () => {
  it("memuat berkas untuk setiap topik BLUEPRINT dengan jumlah soal yang tepat", () => {
    expect(
      files.length,
      "folder content/questions masih kosong",
    ).toBeGreaterThan(0);
    for (const { section, topic, count } of BLUEPRINT) {
      const matching = files.filter(
        (file) => file.section === section && file.topic === topic,
      );
      expect(
        matching.length,
        `topik ${section} ${topic} harus punya tepat satu berkas`,
      ).toBe(1);
      expect(
        matching[0]!.questions.length,
        `jumlah soal ${section} ${topic}`,
      ).toBe(count);
    }
  });

  it("total soal sama dengan 110", () => {
    expect(allQuestions.length).toBe(110);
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
    const stems = allQuestions.map((question) => normalize(question.stem));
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

  it("posisi kunci TWK dan TIU tersebar, tidak ada huruf melebihi 35%", () => {
    const scored = allQuestions.filter(
      (question) => question.section === "TWK" || question.section === "TIU",
    );
    expect(scored.length).toBe(65);
    const tally: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, E: 0 };
    for (const question of scored)
      tally[correctKey(question)] = (tally[correctKey(question)] ?? 0) + 1;
    const limit = Math.ceil(scored.length * 0.35);
    for (const [key, count] of Object.entries(tally)) {
      expect(
        count,
        `kunci ${key} dipakai ${count} kali, melebihi batas ${limit}`,
      ).toBeLessThanOrEqual(limit);
    }
  });
});
