import { BLUEPRINT, type Section } from "@/lib/exam/rules";
import type { OptionKey, QuestionFile } from "@/lib/exam/question";

const KEYS: OptionKey[] = ["A", "B", "C", "D", "E"];

function slugify(topic: string) {
  return topic
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * 110 soal terbit yang mengikuti BLUEPRINT persis, untuk tes integrasi.
 * Kunci jawaban diputar berdasarkan indeks supaya tidak selalu A.
 */
export function fixtureFiles(paket = 1): QuestionFile[] {
  const akhiran = paket === 1 ? "" : `-p${paket}`;
  return BLUEPRINT.map(({ section, topic, count }) => {
    const questions = Array.from({ length: count }, (_, i) => {
      const correct = (i + section.length) % 5;
      const options = KEYS.map((key, index) => ({
        key,
        text: `${topic} pilihan ${key} nomor ${i + 1}`,
        points:
          section === "TKP"
            ? ((index + correct) % 5) + 1
            : index === correct
              ? 5
              : 0,
      }));
      return {
        slug: `${section.toLowerCase()}-${slugify(topic)}-${i + 1}${akhiran}`,
        stem: `Soal ${topic} nomor ${i + 1}: manakah pernyataan yang paling tepat?`,
        options,
        explanation: `Pilihan ${KEYS[correct]} paling tepat karena ${topic} nomor ${i + 1}.`,
        ...(topic === "Empat Konsensus Kebangsaan"
          ? { reference: "UUD NRI 1945, pasal yang relevan dengan soal." }
          : {}),
      };
    });
    return {
      section: section as Section,
      topic,
      status: "published",
      questions,
    };
  });
}

export const FIXTURE_TOTAL = BLUEPRINT.reduce((sum, b) => sum + b.count, 0);
