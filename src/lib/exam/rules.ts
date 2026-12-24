export const SECTIONS = ["TWK", "TIU", "TKP"] as const;
export type Section = (typeof SECTIONS)[number];

export const FORMATIONS = ["umum", "cumlaude", "diaspora", "disabilitas", "disabilitas_netra", "papua"] as const;
export type Formation = (typeof FORMATIONS)[number];

export type Scores = Record<Section, number>;

export const SECTION_NAMES: Record<Section, string> = {
  TWK: "Tes Wawasan Kebangsaan",
  TIU: "Tes Intelegensia Umum",
  TKP: "Tes Karakteristik Pribadi",
};

export const FORMATION_NAMES: Record<Formation, string> = {
  umum: "Umum",
  cumlaude: "Lulusan terbaik (cumlaude)",
  diaspora: "Diaspora",
  disabilitas: "Penyandang disabilitas",
  disabilitas_netra: "Penyandang disabilitas netra",
  papua: "Putra/putri Papua",
};

/** Jumlah soal tiap topik dalam satu simulasi. Total per bagian mengikuti SKD 2026: 30/35/45. */
export const BLUEPRINT: { section: Section; topic: string; count: number }[] = [
  { section: "TWK", topic: "Nasionalisme", count: 6 },
  { section: "TWK", topic: "Integritas", count: 6 },
  { section: "TWK", topic: "Bela Negara", count: 6 },
  { section: "TWK", topic: "Empat Konsensus Kebangsaan", count: 6 },
  { section: "TWK", topic: "Bahasa Indonesia", count: 6 },
  { section: "TIU", topic: "Silogisme", count: 4 },
  { section: "TIU", topic: "Penalaran Induktif", count: 3 },
  { section: "TIU", topic: "Penalaran Analitis", count: 4 },
  { section: "TIU", topic: "Berhitung", count: 4 },
  { section: "TIU", topic: "Deret Angka", count: 4 },
  { section: "TIU", topic: "Perbandingan Kuantitatif", count: 3 },
  { section: "TIU", topic: "Soal Cerita", count: 4 },
  { section: "TIU", topic: "Figural Serial", count: 3 },
  { section: "TIU", topic: "Figural Analogi", count: 3 },
  { section: "TIU", topic: "Figural Matriks", count: 3 },
  { section: "TKP", topic: "Pelayanan Publik", count: 8 },
  { section: "TKP", topic: "Jejaring Kerja", count: 8 },
  { section: "TKP", topic: "Sosial Budaya", count: 8 },
  { section: "TKP", topic: "Adaptasi terhadap Perkembangan TIK", count: 7 },
  { section: "TKP", topic: "Profesionalisme", count: 7 },
  { section: "TKP", topic: "Anti Radikalisme", count: 7 },
];

/** Ambang batas SKD 2026 (KepmenPANRB 674/2026, dikutip dari pemberitaan). */
const PER_SECTION = { TWK: 65, TIU: 80, TKP: 166 };
const TOP_GRADUATE = { Total: 311, TIU: 85 };
const AFFIRMATIVE = { Total: 286, TIU: 60 };

export const THRESHOLDS: Record<Formation, Partial<Record<Section | "Total", number>>> = {
  umum: PER_SECTION,
  cumlaude: TOP_GRADUATE,
  diaspora: TOP_GRADUATE,
  disabilitas: AFFIRMATIVE,
  disabilitas_netra: AFFIRMATIVE,
  papua: AFFIRMATIVE,
};

export function durationMinutes(formation: Formation) {
  return formation === "disabilitas_netra" ? 130 : 100;
}

export function scoreItems(items: { section: Section; points: number }[]): Scores {
  const scores: Scores = { TWK: 0, TIU: 0, TKP: 0 };
  for (const item of items) scores[item.section] += item.points;
  return scores;
}

export function evaluate(formation: Formation, scores: Scores) {
  const total = scores.TWK + scores.TIU + scores.TKP;
  const requirements = Object.entries(THRESHOLDS[formation]).map(([label, minimum]) => {
    const score = label === "Total" ? total : scores[label as Section];
    return { label, score, minimum, met: score >= minimum };
  });
  return { total, passed: requirements.every((r) => r.met), requirements };
}

export class NotEnoughQuestionsError extends Error {}

/**
 * Ambil 110 soal acak sesuai BLUEPRINT. `seenAt` (id soal → waktu terakhir dilihat) membuat
 * soal yang belum pernah dilihat terpilih dulu, lalu yang paling lama tidak muncul.
 */
export function pickQuestions<T extends { id: string; section: Section; topic: string }>(
  pool: T[],
  seenAt: ReadonlyMap<string, number> = new Map(),
): T[] {
  const picked = BLUEPRINT.flatMap(({ section, topic, count }) => {
    // sort stabil: soal dengan waktu yang sama tetap dalam urutan acak dari shuffle.
    const candidates = shuffle(pool.filter((q) => q.section === section && q.topic === topic)).sort(
      (a, b) => (seenAt.get(a.id) ?? 0) - (seenAt.get(b.id) ?? 0),
    );
    if (candidates.length < count) {
      throw new NotEnoughQuestionsError(`${topic}: perlu ${count} soal, tersedia ${candidates.length}`);
    }
    return candidates.slice(0, count);
  });
  return SECTIONS.flatMap((section) => shuffle(picked.filter((q) => q.section === section)));
}

/** Banyaknya paket 110 soal yang bisa dibentuk tanpa soal berulang dari stok ini. */
export function packCount(pool: { section: Section; topic: string }[]): number {
  return Math.min(
    ...BLUEPRINT.map(({ section, topic, count }) =>
      Math.floor(pool.filter((q) => q.section === section && q.topic === topic).length / count),
    ),
  );
}

/** Paket terbuka bila semua paket sebelumnya selesai, atau paket itu sendiri sudah pernah selesai. */
export function isPackOpen(paket: number, finished: ReadonlySet<number>): boolean {
  if (finished.has(paket)) return true;
  for (let n = 1; n < paket; n++) if (!finished.has(n)) return false;
  return true;
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
