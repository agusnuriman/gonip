/**
 * Generator TIU numerik: Berhitung (4), Deret Angka (4), Perbandingan Kuantitatif (3; satu soal tiga data).
 * Kunci dihitung oleh kode (bukan ditulis tangan), lalu berkas JSON ditulis ke content/questions/.
 * Jalankan: node node_modules\tsx\dist\cli.mjs scripts/generate-tiu.ts
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT = path.resolve(process.cwd(), "content/questions/paket-1");
const KEYS = ["A", "B", "C", "D", "E"] as const;

type Option = { key: string; text: string; points: number };
type Question = {
  slug: string;
  stem: string;
  options: Option[];
  explanation: string;
};
type File = {
  section: "TIU";
  topic: string;
  status: "published";
  questions: Question[];
};

/** Sisipkan jawaban benar pada posisi kunci, isi sisanya dengan pengecoh. */
function numericOptions(
  correct: string,
  distractors: string[],
  keyIndex: number,
): Option[] {
  const texts = [...distractors];
  texts.splice(keyIndex, 0, correct);
  if (texts.length !== 5 || new Set(texts).size !== 5) {
    throw new Error(
      `opsi tidak unik/kurang untuk jawaban "${correct}": ${texts.join(", ")}`,
    );
  }
  return texts.map((text, i) => ({
    key: KEYS[i]!,
    text,
    points: text === correct ? 5 : 0,
  }));
}

// ---- Berhitung: nilai dihitung kode, jawaban selalu bilangan bulat ----
const berhitung: Question[] = [
  {
    slug: "tiu-berhitung-1",
    stem: "Hasil dari 0,75 × 8 − 2 adalah ...",
    value: (3 * 8) / 4 - 2,
    distractors: ["3", "5", "6", "2"],
    keyIndex: 0,
    explanation: "0,75 × 8 = 6, kemudian 6 − 2 = 4.",
  },
  {
    slug: "tiu-berhitung-2",
    stem: "15% dari 240 adalah ...",
    value: (15 * 240) / 100,
    distractors: ["30", "32", "40", "35"],
    keyIndex: 1,
    explanation: "15% × 240 = (15 × 240) / 100 = 3600 / 100 = 36.",
  },
  {
    slug: "tiu-berhitung-3",
    stem: "Hasil dari 2^5 − 3^3 adalah ...",
    value: 2 ** 5 - 3 ** 3,
    distractors: ["4", "6", "7", "3"],
    keyIndex: 2,
    explanation: "2^5 = 32 dan 3^3 = 27, sehingga 32 − 27 = 5.",
  },
  {
    slug: "tiu-berhitung-4",
    stem: "120 ÷ 6 + 4 × 3 = ...",
    value: 120 / 6 + 4 * 3,
    distractors: ["28", "30", "26", "24"],
    keyIndex: 3,
    explanation:
      "Kerjakan pembagian dan perkalian lebih dulu: 120 ÷ 6 = 20 dan 4 × 3 = 12, lalu 20 + 12 = 32.",
  },
].map(({ slug, stem, value, distractors, keyIndex, explanation }) => {
  if (!Number.isInteger(value))
    throw new Error(`${slug}: nilai ${value} bukan bilangan bulat`);
  return {
    slug,
    stem,
    explanation,
    options: numericOptions(String(value), distractors, keyIndex),
  };
});

// ---- Deret Angka: suku berikutnya dihitung dari aturan deret ----
const deret: Question[] = [
  {
    slug: "tiu-deret-1",
    stem: "2, 4, 8, 16, ... Angka selanjutnya adalah",
    value: 16 * 2,
    distractors: ["24", "30", "28", "20"],
    keyIndex: 1,
    explanation: "Setiap suku dikali 2, jadi 16 × 2 = 32.",
  },
  {
    slug: "tiu-deret-2",
    stem: "3, 6, 11, 18, 27, ... Angka selanjutnya adalah",
    value: 27 + 11,
    distractors: ["36", "40", "35", "42"],
    keyIndex: 2,
    explanation:
      "Selisih antar suku bertambah 2 tiap langkah (+3, +5, +7, +9), jadi berikut +11: 27 + 11 = 38.",
  },
  {
    slug: "tiu-deret-3",
    stem: "100, 95, 85, 70, ... Angka selanjutnya adalah",
    value: 70 - 20,
    distractors: ["55", "60", "65", "45"],
    keyIndex: 3,
    explanation:
      "Selisih menurun bertambah 5 tiap langkah (−5, −10, −15), jadi berikut −20: 70 − 20 = 50.",
  },
  {
    slug: "tiu-deret-4",
    stem: "1, 1, 2, 3, 5, 8, ... Angka selanjutnya adalah",
    value: 5 + 8,
    distractors: ["11", "12", "15", "10"],
    keyIndex: 4,
    explanation:
      "Deret Fibonacci: setiap suku adalah jumlah dua suku sebelumnya, jadi 5 + 8 = 13.",
  },
].map(({ slug, stem, value, distractors, keyIndex, explanation }) => {
  if (!Number.isInteger(value))
    throw new Error(`${slug}: nilai ${value} bukan bilangan bulat`);
  return {
    slug,
    stem,
    explanation,
    options: numericOptions(String(value), distractors, keyIndex),
  };
});

// ---- Perbandingan Kuantitatif: hubungan P dan Q dihitung dari nilai keduanya ----
const RELATION = {
  gt: "P lebih besar daripada Q",
  lt: "P lebih kecil daripada Q",
  eq: "P sama dengan Q",
  double: "P sama dengan dua kali Q",
  unknown: "Hubungan P dan Q tidak dapat ditentukan",
} as const;
const RELATION_ORDER = ["gt", "lt", "eq", "double", "unknown"] as const;

function relationOptions(
  P: number,
  Q: number,
): { options: Option[]; relation: string } {
  const relation = P > Q ? "gt" : P < Q ? "lt" : "eq";
  const options = RELATION_ORDER.map((r, i) => ({
    key: KEYS[i]! as string,
    text: RELATION[r],
    points: r === relation ? 5 : 0,
  }));
  return { options, relation };
}

const perbandingan: Question[] = [
  {
    slug: "tiu-perbandingan-1",
    stem: "Diketahui P = 0,4 × 50 dan Q = 18. Hubungan yang benar antara P dan Q adalah ...",
    P: (40 * 50) / 100,
    Q: 18,
    explanation: "P = 0,4 × 50 = 20 dan Q = 18, jadi P lebih besar daripada Q.",
  },
  {
    slug: "tiu-perbandingan-2",
    stem: "Diketahui P = 1 + 2 + 3 + 4 + 5 dan Q = 3 × 5. Hubungan yang benar antara P dan Q adalah ...",
    P: 1 + 2 + 3 + 4 + 5,
    Q: 3 * 5,
    explanation: "P = 15 dan Q = 15, jadi P sama dengan Q.",
  },
].map(({ slug, stem, P, Q, explanation }) => ({
  slug,
  stem,
  explanation,
  options: relationOptions(P, Q).options,
}));

/** Tiga data (naskah: "dua atau tiga data"): kunci = urutan naik yang dihitung dari nilainya. */
function orderOptions(values: Record<string, number>, candidates: string[]): Option[] {
  if (new Set(Object.values(values)).size !== Object.keys(values).length) {
    throw new Error("nilai harus berbeda agar urutannya tunggal");
  }
  const truth = Object.keys(values)
    .sort((a, b) => values[a]! - values[b]!)
    .join(" < ");
  if (candidates.filter((c) => c === truth).length !== 1) {
    throw new Error(`opsi harus memuat "${truth}" tepat sekali`);
  }
  return candidates.map((text, i) => ({
    key: KEYS[i]! as string,
    text,
    points: text === truth ? 5 : 0,
  }));
}

perbandingan.push({
  slug: "tiu-perbandingan-3",
  stem: "Diketahui P = 7 × 3, Q = 6 × 4, dan R = 45 − 23. Urutan yang benar dari nilai terkecil ke terbesar adalah ...",
  explanation: "P = 21, Q = 24, dan R = 22. Dari yang terkecil: P (21), R (22), lalu Q (24).",
  options: orderOptions({ P: 7 * 3, Q: 6 * 4, R: 45 - 23 }, [
    "Q < P < R",
    "P < R < Q",
    "P < Q < R",
    "R < P < Q",
    "R < Q < P",
  ]),
});

const files: File[] = [
  { section: "TIU", topic: "Berhitung", status: "published", questions: berhitung },
  { section: "TIU", topic: "Deret Angka", status: "published", questions: deret },
  {
    section: "TIU",
    topic: "Perbandingan Kuantitatif",
    status: "published",
    questions: perbandingan,
  },
];

const FILE_NAMES: Record<string, string> = {
  Berhitung: "tiu-berhitung.json",
  "Deret Angka": "tiu-deret-angka.json",
  "Perbandingan Kuantitatif": "tiu-perbandingan-kuantitatif.json",
};

async function main() {
  await mkdir(OUT, { recursive: true });
  for (const file of files) {
    const name = FILE_NAMES[file.topic]!;
    await writeFile(
      path.join(OUT, name),
      `${JSON.stringify(file, null, 2)}\n`,
      "utf8",
    );
    console.log(`${name}: ${file.questions.length} soal`);
  }
}

void main();
