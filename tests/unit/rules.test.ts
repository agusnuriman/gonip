import { expect, test } from "vitest";
import {
  BLUEPRINT,
  durationMinutes,
  evaluate,
  isPackOpen,
  NotEnoughQuestionsError,
  packCount,
  pickQuestions,
  scoreItems,
  type Section,
} from "@/lib/exam/rules";

const count = (section: Section) =>
  BLUEPRINT.filter((b) => b.section === section).reduce((n, b) => n + b.count, 0);

test("kuota mengikuti format SKD 2026", () => {
  expect([count("TWK"), count("TIU"), count("TKP")]).toEqual([30, 35, 45]);
});

test("nama subtopik TWK dan TKP memakai istilah KepmenPANRB 674/2026", () => {
  const topics = (section: Section) => BLUEPRINT.filter((b) => b.section === section).map((b) => b.topic);
  expect(topics("TWK")).toEqual([
    "Nasionalisme",
    "Integritas",
    "Bela Negara",
    "Empat Konsensus Kebangsaan",
    "Bahasa Indonesia",
  ]);
  expect(topics("TKP")).toEqual([
    "Pelayanan Publik",
    "Jejaring Kerja",
    "Sosial Budaya",
    "Adaptasi terhadap Perkembangan TIK",
    "Profesionalisme",
    "Anti Radikalisme",
  ]);
});

test("durasi lebih panjang hanya untuk disabilitas netra", () => {
  expect(durationMinutes("umum")).toBe(100);
  expect(durationMinutes("disabilitas")).toBe(100);
  expect(durationMinutes("disabilitas_netra")).toBe(130);
});

test.each([
  ["umum", 65, 80, 166, true],
  ["umum", 150, 75, 225, false],
  ["umum", 60, 175, 225, false],
  ["umum", 150, 175, 165, false],
  ["cumlaude", 60, 85, 166, true],
  ["diaspora", 65, 80, 166, false],
  ["cumlaude", 60, 85, 165, false],
  ["papua", 60, 60, 166, true],
  ["disabilitas", 60, 60, 165, false],
  ["disabilitas_netra", 100, 55, 200, false],
] as const)("%s dengan TWK %i, TIU %i, TKP %i: lulus = %s", (formation, TWK, TIU, TKP, passed) => {
  expect(evaluate(formation, { TWK, TIU, TKP })).toMatchObject({ total: TWK + TIU + TKP, passed });
});

test("syarat formasi menyebut bagian yang belum terpenuhi", () => {
  expect(evaluate("umum", { TWK: 70, TIU: 75, TKP: 180 }).requirements).toEqual([
    { label: "TWK", score: 70, minimum: 65, met: true },
    { label: "TIU", score: 75, minimum: 80, met: false },
    { label: "TKP", score: 180, minimum: 166, met: true },
  ]);
  expect(evaluate("papua", { TWK: 60, TIU: 60, TKP: 166 }).requirements.map((r) => r.label)).toEqual(["Total", "TIU"]);
});

test("skor dijumlahkan per bagian", () => {
  expect(
    scoreItems([
      { section: "TWK", points: 5 },
      { section: "TKP", points: 3 },
      { section: "TKP", points: 4 },
    ]),
  ).toEqual({ TWK: 5, TIU: 0, TKP: 7 });
});

const pool = BLUEPRINT.flatMap((b) =>
  Array.from({ length: b.count + 2 }, (_, i) => ({ section: b.section, topic: b.topic, id: `${b.topic}-${i}` })),
);

test("memilih 110 soal unik sesuai kuota topik, urut per bagian", () => {
  const picked = pickQuestions(pool);
  expect(new Set(picked.map((q) => q.id)).size).toBe(110);
  expect(picked.map((q) => q.section)).toEqual([
    ...Array(30).fill("TWK"),
    ...Array(35).fill("TIU"),
    ...Array(45).fill("TKP"),
  ]);
  for (const b of BLUEPRINT) expect(picked.filter((q) => q.topic === b.topic)).toHaveLength(b.count);
});

test("mengacak soal di dalam bagian", () => {
  const topics = pickQuestions(pool).slice(0, 30).map((q) => q.topic);
  const changes = topics.filter((t, i) => i > 0 && t !== topics[i - 1]).length;
  expect(changes).toBeGreaterThan(5);
});

test("menolak bila satu topik kekurangan soal", () => {
  expect(() => pickQuestions(pool.filter((q) => q.topic !== "Silogisme"))).toThrow(NotEnoughQuestionsError);
});

test("soal yang belum pernah dilihat didahulukan", () => {
  const stok = BLUEPRINT.flatMap((b) =>
    Array.from({ length: b.count * 2 }, (_, i) => ({ section: b.section, topic: b.topic, id: `${b.topic}-${i}` })),
  );
  const pertama = pickQuestions(stok);
  const kedua = pickQuestions(stok, new Map(pertama.map((q) => [q.id, 1])));
  const dilihat = new Set(pertama.map((q) => q.id));
  expect(kedua).toHaveLength(110);
  expect(kedua.filter((q) => dilihat.has(q.id))).toEqual([]);
});

test("bila stok baru habis, soal yang paling lama dilihat dipakai lebih dulu", () => {
  const stok = BLUEPRINT.flatMap((b) =>
    Array.from({ length: b.count * 2 }, (_, i) => ({ section: b.section, topic: b.topic, id: `${b.topic}-${i}`, i, b })),
  );
  const dilihat = new Map(stok.map((q) => [q.id, q.i < q.b.count ? 100 : 200]));
  expect(pickQuestions(stok, dilihat).every((q) => q.i < q.b.count)).toBe(true);
});

test("jumlah paket mengikuti topik yang stoknya paling sedikit", () => {
  const stok = BLUEPRINT.flatMap((b) => Array.from({ length: b.count * 3 }, () => ({ section: b.section, topic: b.topic })));
  expect(packCount(stok)).toBe(3);
  expect(packCount(stok.slice(1))).toBe(2);
  expect(packCount([])).toBe(0);
});

test("paket terbuka berurutan, dan paket yang sudah selesai tetap terbuka", () => {
  expect(isPackOpen(1, new Set())).toBe(true);
  expect(isPackOpen(2, new Set())).toBe(false);
  expect(isPackOpen(2, new Set([1]))).toBe(true);
  expect(isPackOpen(3, new Set([1]))).toBe(false);
  expect(isPackOpen(3, new Set([3]))).toBe(true);
  expect(isPackOpen(4, new Set([3]))).toBe(false);
});
