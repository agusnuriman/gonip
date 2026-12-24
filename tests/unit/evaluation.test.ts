import { describe, expect, test } from "vitest";
import { BLUEPRINT } from "@/lib/exam/rules";
import { buildEvaluation, formatDuration, MATERI } from "@/lib/exam/evaluation";

type Input = Parameters<typeof buildEvaluation>[0];
const item = (section: "TWK" | "TIU" | "TKP", points: number, selectedKey: "A" | null = "A") => ({ section, points, selectedKey });

const lemah: Input = {
  requirements: [
    { label: "TWK", score: 60, minimum: 65, met: false },
    { label: "TIU", score: 100, minimum: 80, met: true },
    { label: "TKP", score: 170, minimum: 166, met: true },
  ],
  sections: [
    { section: "TWK", score: 60, maximum: 150 },
    { section: "TIU", score: 100, maximum: 175 },
    { section: "TKP", score: 170, maximum: 225 },
  ],
  topics: [
    { section: "TWK", topic: "Bela Negara", percentage: 0 },
    { section: "TIU", topic: "Silogisme", percentage: 50 },
    { section: "TKP", topic: "Sosial Budaya", percentage: 90 },
  ],
  items: [item("TWK", 0), item("TWK", 0, null), item("TIU", 5), item("TKP", 3)],
};

describe("buildEvaluation", () => {
  test("menyebut syarat yang belum terpenuhi dan soal kosong", () => {
    expect(buildEvaluation(lemah).kekurangan).toEqual([
      "Nilai TWK 60, kurang 5 poin dari batas 65.",
      "1 dari 4 soal tidak dijawab.",
    ]);
  });

  test("mendahulukan bagian dengan capaian terendah", () => {
    const { perbaikan } = buildEvaluation(lemah);
    expect(perbaikan[0]).toContain("TWK");
    expect(perbaikan[0]).toContain("40%");
    expect(perbaikan.some((p) => p.includes("tidak mengurangi nilai"))).toBe(true);
  });

  test("materi hanya memuat topik di bawah 80%, dari yang terendah, paling banyak lima", () => {
    expect(buildEvaluation(lemah).materi.map((m) => m.topic)).toEqual(["Bela Negara", "Silogisme"]);
    const banyak = BLUEPRINT.map(({ section, topic }) => ({ section, topic, percentage: 10 }));
    expect(buildEvaluation({ ...lemah, topics: banyak }).materi).toHaveLength(5);
  });

  test("hasil sempurna tidak menampilkan kotak kosong", () => {
    const sempurna = buildEvaluation({
      requirements: lemah.requirements.map((r) => ({ ...r, met: true })),
      sections: lemah.sections.map((s) => ({ ...s, score: s.maximum })),
      topics: lemah.topics.map((t) => ({ ...t, percentage: 100 })),
      items: [item("TWK", 5), item("TKP", 5)],
    });
    expect(sempurna.kekurangan).toHaveLength(1);
    expect(sempurna.perbaikan).toHaveLength(1);
    expect(sempurna.materi).toEqual([]);
  });

  test("setiap topik BLUEPRINT punya materi", () => {
    for (const { topic } of BLUEPRINT) expect(MATERI[topic], topic).toBeTruthy();
  });
});

test.each([
  [33_000, "33 detik"],
  [60_000, "1 menit"],
  [5_400_000, "1 jam 30 menit"],
  [6_000_000, "1 jam 40 menit"],
  [3_600_000, "1 jam"],
])("formatDuration(%i) = %s", (ms, teks) => expect(formatDuration(ms)).toBe(teks));
