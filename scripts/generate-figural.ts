/**
 * Generator TIU Figural: Serial (3), Analogi (3), Matriks (3).
 * Serial dan Analogi berbasis jumlah titik; Matriks berupa kisi 3 × 3 bergambar.
 * Serial dan Analogi: Setiap gambar dibungkus <g> agar jumlah titik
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

// ---- Figural Matriks: matriks 3 × 3 bergambar, sel kanan bawah dicari ----
// Tiap sel ditandai data-* agar tes bisa menurunkan jawaban tanpa membaca generator.
type Cell = { shape: "lingkaran" | "segitiga" | "persegi" | "panah"; count: 1 | 2 | 3; fill: "kosong" | "setengah" | "penuh"; rot: 0 | 90 | 180 };
const INK = "#2C40A7";
const CELL = 96;

function shapeSvg(cell: Cell, cx: number, cy: number, s: number, clipId: string): string {
  const fill = cell.fill === "penuh" ? INK : "none";
  const half = cell.fill === "setengah" ? ` clip-path="url(#${clipId})"` : "";
  const draw = (attrs: string) =>
    cell.shape === "lingkaran"
      ? `<circle cx="${cx}" cy="${cy}" r="${s}" ${attrs}/>`
      : cell.shape === "persegi"
        ? `<rect x="${cx - s * 0.86}" y="${cy - s * 0.86}" width="${s * 1.72}" height="${s * 1.72}" ${attrs}/>`
        : cell.shape === "segitiga"
          ? `<path d="M${cx} ${cy - s}L${cx + s * 0.95} ${cy + s * 0.7}L${cx - s * 0.95} ${cy + s * 0.7}Z" ${attrs}/>`
          : `<path d="M${cx} ${cy - s}L${cx + s * 0.8} ${cy - s * 0.1}H${cx + s * 0.3}V${cy + s}H${cx - s * 0.3}V${cy - s * 0.1}H${cx - s * 0.8}Z" transform="rotate(${cell.rot} ${cx} ${cy})" ${attrs}/>`;
  const outline = draw(`fill="${fill}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"`);
  return cell.fill === "setengah" ? `${outline}${draw(`fill="${INK}"${half}`)}` : outline;
}

/** Satu sel bergambar di (x, y). Bentuk disusun mendatar sebanyak count. */
function cellSvg(cell: Cell, x: number, y: number, id: string): string {
  const s = cell.count === 1 ? 26 : cell.count === 2 ? 17 : 11;
  const step = s * 2 + 7;
  const first = x + CELL / 2 - ((cell.count - 1) * step) / 2;
  let shapes = "";
  for (let i = 0; i < cell.count; i++) shapes += shapeSvg(cell, first + i * step, y + CELL / 2, s, id);
  const clip = cell.fill === "setengah" ? `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${CELL / 2}" height="${CELL}"/></clipPath>` : "";
  const attrs = (["shape", "count", "fill", "rot"] as const).map((k) => ` data-${k}="${cell[k]}"`).join("");
  return `<g data-cell${attrs}>${clip}<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="8" fill="#fff" stroke="#E6DCC8" stroke-width="2"/>${shapes}</g>`;
}

function matrixSvg(grid: Cell[]): string {
  const gap = 10;
  const size = CELL * 3 + gap * 4;
  let inner = "";
  for (let i = 0; i < 9; i++) {
    const x = gap + (i % 3) * (CELL + gap);
    const y = gap + Math.floor(i / 3) * (CELL + gap);
    inner +=
      i === 8
        ? `<g data-cell data-blank><rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="8" fill="#FDE3F1" stroke="#F237A1" stroke-width="3" stroke-dasharray="8 6"/><text x="${x + CELL / 2}" y="${y + CELL / 2 + 16}" text-anchor="middle" font-family="sans-serif" font-size="44" font-weight="700" fill="#F237A1">?</text></g>`
        : cellSvg(grid[i]!, x, y, `h${i}`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${inner}</svg>`;
}

function optionSvg(cell: Cell, id: string): string {
  const size = CELL + 8;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${cellSvg(cell, 4, 4, id)}</svg>`;
}

type MatrixSpec = { slug: string; stem: string; grid: Cell[]; answer: Cell; distractors: Cell[]; explanation: string };

const base = { count: 1, fill: "kosong", rot: 0 } as const;
const c = (over: Partial<Cell>): Cell => ({ shape: "lingkaran", ...base, ...over });
const SHAPES = ["lingkaran", "segitiga", "persegi"] as const;
const FILLS = ["kosong", "setengah", "penuh"] as const;
const ROTS = [0, 90, 180] as const;

const matrixSpecs: MatrixSpec[] = [
  {
    // bentuk tetap per baris, jumlah bertambah per kolom
    slug: "tiu-figural-matriks-1",
    stem: "Perhatikan matriks gambar di atas, baris demi baris dan kolom demi kolom. Gambar mana yang tepat mengisi kotak bertanda tanya?",
    grid: SHAPES.flatMap((shape) => ([1, 2, 3] as const).map((count) => c({ shape, count }))),
    answer: c({ shape: "persegi", count: 3 }),
    distractors: [c({ shape: "persegi", count: 2 }), c({ shape: "segitiga", count: 3 }), c({ shape: "lingkaran", count: 3 }), c({ shape: "persegi", count: 3, fill: "penuh" })],
    explanation:
      "Setiap baris memakai satu bentuk yang sama (lingkaran, segitiga, persegi), dan dari kiri ke kanan jumlahnya bertambah satu, satu, dua, tiga. Baris ketiga berisi persegi, jadi kotak terakhir berisi tiga persegi kosong.",
  },
  {
    // bentuk berputar seperti bujur sangkar Latin, isian tetap per kolom
    slug: "tiu-figural-matriks-2",
    stem: "Bentuk dan isian pada matriks di atas masing-masing mengikuti pola tertentu. Gambar mana yang melengkapi kotak bertanda tanya?",
    grid: [0, 1, 2].flatMap((row) => [0, 1, 2].map((col) => c({ shape: SHAPES[(row + col) % 3]!, fill: FILLS[col]! }))),
    answer: c({ shape: "segitiga", fill: "penuh" }),
    distractors: [c({ shape: "segitiga", fill: "setengah" }), c({ shape: "persegi", fill: "penuh" }), c({ shape: "lingkaran", fill: "penuh" }), c({ shape: "segitiga", fill: "kosong" })],
    explanation:
      "Setiap baris memuat lingkaran, segitiga, dan persegi masing-masing sekali. Baris ketiga sudah punya persegi dan lingkaran, jadi yang kurang adalah segitiga. Isian mengikuti kolom: kolom kiri kosong, tengah setengah, kanan penuh. Jawabannya segitiga berisi penuh.",
  },
  {
    // arah panah berputar 90 derajat per kolom, jumlah tetap per baris
    slug: "tiu-figural-matriks-3",
    stem: "Lengkapi matriks gambar di atas. Gambar mana yang tepat untuk kotak bertanda tanya?",
    grid: ([1, 2, 3] as const).flatMap((count) => ROTS.map((rot) => c({ shape: "panah", count, rot }))),
    answer: c({ shape: "panah", count: 3, rot: 180 }),
    distractors: [c({ shape: "panah", count: 3, rot: 90 }), c({ shape: "panah", count: 2, rot: 180 }), c({ shape: "panah", count: 3, rot: 0 }), c({ shape: "panah", count: 1, rot: 180 })],
    explanation:
      "Dari kiri ke kanan, panah berputar 90 derajat searah jarum jam: atas, kanan, bawah. Jumlah panah tetap dalam satu baris: satu, dua, lalu tiga. Kotak terakhir berisi tiga panah yang menunjuk ke bawah.",
  },
];

const matriks: Question[] = matrixSpecs.map(({ slug, stem, grid, answer, distractors, explanation }, n) => {
  // Posisi kunci digeser per soal supaya tidak selalu di huruf yang sama.
  const order = [...distractors];
  order.splice((n * 2 + 1) % 5, 0, answer);
  return {
    slug,
    stem,
    figureSvg: matrixSvg(grid),
    explanation,
    options: order.map((cell, i) => ({
      key: KEYS[i]! as string,
      text: `Gambar ${KEYS[i]!}`,
      figureSvg: optionSvg(cell, `o${i}`),
      points: cell === answer ? 5 : 0,
    })),
  };
});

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
