/**
 * Generator TIU Figural: Serial (3), Analogi (3), Matriks (3).
 * Aturan berbasis JUMLAH bentuk (titik). Setiap gambar dibungkus <g> agar jumlah titik
 * per langkah bisa dihitung ulang oleh tes. Tepat satu opsi memenuhi aturan.
 * Jalankan: node node_modules\tsx\dist\cli.mjs scripts/generate-figural.ts
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT = path.resolve(process.cwd(), "content/questions");
const KEYS = ["A", "B", "C", "D", "E"] as const;
const GAP = 24;
const R = 7;

type Option = { key: string; text: string; figureSvg: string; points: number };
type Question = {
  slug: string;
  stem: string;
  figureSvg: string;
  options: Option[];
  explanation: string;
};
type File = {
  section: "TIU";
  topic: string;
  status: "draft";
  questions: Question[];
};

function circles(count: number, xOffset: number): string {
  let out = "";
  for (let i = 0; i < count; i++) {
    out += `<circle cx="${xOffset + 12 + i * GAP}" cy="40" r="${R}" fill="#2C40A7"/>`;
  }
  return out;
}

/** Beberapa langkah berurutan, tiap langkah satu <g>. Lebar blok mengikuti titik terbanyak. */
function sequenceSvg(counts: number[]): string {
  const block = Math.max(...counts) * GAP + 32;
  let inner = "";
  counts.forEach((count, index) => {
    inner += `<g>${circles(count, index * block)}</g>`;
  });
  const width = counts.length * block + 12;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="80" viewBox="0 0 ${width} 80">${inner}</svg>`;
}

function singleSvg(count: number): string {
  const width = count * GAP + 24;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="80" viewBox="0 0 ${width} 80"><g>${circles(count, 0)}</g></svg>`;
}

/** Susun 5 opsi gambar; tepat satu jumlahnya === expected, dan jumlahnya semua berbeda. */
function figureOptions(counts: number[], expected: number): Option[] {
  if (counts.length !== 5 || new Set(counts).size !== 5) {
    throw new Error(
      `jumlah opsi figural harus 5 dan unik: ${counts.join(", ")}`,
    );
  }
  if (counts.filter((c) => c === expected).length !== 1) {
    throw new Error(
      `harus tepat satu opsi bernilai ${expected}: ${counts.join(", ")}`,
    );
  }
  return counts.map((count, i) => ({
    key: KEYS[i]! as string,
    text: `Gambar ${KEYS[i]!}`,
    figureSvg: singleSvg(count),
    points: count === expected ? 5 : 0,
  }));
}

// ---- Figural Serial: 4 langkah, selisih tetap, cari langkah ke-5 ----
const serial: Question[] = [
  {
    slug: "tiu-figural-serial-1",
    counts: [1, 2, 3, 4],
    expected: 5,
    options: [3, 5, 6, 7, 8],
    explanation:
      "Jumlah titik bertambah 1 tiap langkah (1, 2, 3, 4), jadi gambar berikutnya berisi 5 titik.",
  },
  {
    slug: "tiu-figural-serial-2",
    counts: [2, 4, 6, 8],
    expected: 10,
    options: [10, 9, 11, 12, 8],
    explanation:
      "Jumlah titik bertambah 2 tiap langkah (2, 4, 6, 8), jadi gambar berikutnya berisi 10 titik.",
  },
  {
    slug: "tiu-figural-serial-3",
    counts: [1, 3, 5, 7],
    expected: 9,
    options: [8, 11, 9, 10, 12],
    explanation:
      "Jumlah titik bertambah 2 tiap langkah (1, 3, 5, 7), jadi gambar berikutnya berisi 9 titik.",
  },
].map(({ slug, counts, expected, options, explanation }) => ({
  slug,
  stem: `Perhatikan rangkaian gambar dengan jumlah titik ${counts.join(", ")}, dan seterusnya. Gambar selanjutnya adalah ...`,
  figureSvg: sequenceSvg(counts),
  explanation,
  options: figureOptions(options, expected),
}));

// ---- Figural Analogi: A : B :: C : ? dengan selisih tetap (B − A) ----
const analogi: Question[] = [
  {
    slug: "tiu-figural-analogi-1",
    counts: [2, 5, 3],
    expected: 6,
    options: [6, 5, 7, 8, 4],
    explanation:
      "Hubungan gambar pertama ke kedua adalah bertambah 3 titik (2 → 5). Diterapkan pada gambar ketiga (3), hasilnya 3 + 3 = 6 titik.",
  },
  {
    slug: "tiu-figural-analogi-2",
    counts: [1, 4, 6],
    expected: 9,
    options: [8, 9, 10, 7, 11],
    explanation:
      "Gambar pertama ke kedua bertambah 3 titik (1 → 4). Diterapkan pada gambar ketiga (6), hasilnya 6 + 3 = 9 titik.",
  },
  {
    slug: "tiu-figural-analogi-3",
    counts: [3, 7, 2],
    expected: 6,
    options: [5, 7, 6, 8, 9],
    explanation:
      "Gambar pertama ke kedua bertambah 4 titik (3 → 7). Diterapkan pada gambar ketiga (2), hasilnya 2 + 4 = 6 titik.",
  },
].map(({ slug, counts, expected, options, explanation }) => ({
  slug,
  stem: `Gambar berisi ${counts[0]} titik berbanding gambar berisi ${counts[1]} titik, sebagaimana gambar berisi ${counts[2]} titik berbanding ...`,
  figureSvg: sequenceSvg(counts),
  explanation,
  options: figureOptions(options, expected),
}));

// ---- Figural Matriks: 4 langkah, suku berikutnya = jumlah dua suku sebelumnya ----
const matriks: Question[] = [
  {
    slug: "tiu-figural-matriks-1",
    counts: [1, 2, 3, 5],
    expected: 8,
    options: [8, 7, 9, 10, 6],
    explanation:
      "Jumlah titik tiap langkah adalah jumlah dua langkah sebelumnya (1, 2, 3, 5), jadi berikutnya 3 + 5 = 8 titik.",
  },
  {
    slug: "tiu-figural-matriks-2",
    counts: [2, 3, 5, 8],
    expected: 13,
    options: [11, 13, 12, 15, 10],
    explanation:
      "Pola jumlah dua langkah sebelumnya (2, 3, 5, 8), jadi berikutnya 5 + 8 = 13 titik.",
  },
  {
    slug: "tiu-figural-matriks-3",
    counts: [1, 3, 4, 7],
    expected: 11,
    options: [10, 12, 11, 14, 9],
    explanation:
      "Pola jumlah dua langkah sebelumnya (1, 3, 4, 7), jadi berikutnya 4 + 7 = 11 titik.",
  },
].map(({ slug, counts, expected, options, explanation }) => ({
  slug,
  stem: `Perhatikan pola jumlah titik ${counts.join(", ")}, dan seterusnya. Gambar yang tepat untuk melanjutkan adalah ...`,
  figureSvg: sequenceSvg(counts),
  explanation,
  options: figureOptions(options, expected),
}));

const files: File[] = [
  {
    section: "TIU",
    topic: "Figural Serial",
    status: "draft",
    questions: serial,
  },
  {
    section: "TIU",
    topic: "Figural Analogi",
    status: "draft",
    questions: analogi,
  },
  {
    section: "TIU",
    topic: "Figural Matriks",
    status: "draft",
    questions: matriks,
  },
];

const FILE_NAMES: Record<string, string> = {
  "Figural Serial": "tiu-figural-serial.json",
  "Figural Analogi": "tiu-figural-analogi.json",
  "Figural Matriks": "tiu-figural-matriks.json",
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
