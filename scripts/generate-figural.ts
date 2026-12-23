/**
 * Generator TIU Figural: Serial (3), Analogi (3), Matriks (3), semuanya bergambar.
 * Tiap sel ditandai data-* agar tes bisa menurunkan jawaban sendiri.
 * Tepat satu opsi memenuhi aturan.
 * Jalankan: node node_modules\tsx\dist\cli.mjs scripts/generate-figural.ts
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT = path.resolve(process.cwd(), "content/questions/paket-1");
const KEYS = ["A", "B", "C", "D", "E"] as const;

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
  status: "published";
  questions: Question[];
};

// ---- Sel bergambar bersama untuk Serial, Analogi, dan Matriks ----
// Tiap sel ditandai data-* agar tes bisa menurunkan jawaban tanpa membaca generator.
type Cell = { shape: "lingkaran" | "segitiga" | "persegi" | "panah"; count: 1 | 2 | 3; fill: "kosong" | "setengah" | "penuh"; rot: 0 | 90 | 180 | 270 };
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
  return `<g data-cell="1"${attrs}>${clip}<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="8" fill="#fff" stroke="#E6DCC8" stroke-width="2"/>${shapes}</g>`;
}

function blankSvg(x: number, y: number): string {
  return `<g data-cell="1" data-blank="1"><rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="8" fill="#FDE3F1" stroke="#F237A1" stroke-width="3" stroke-dasharray="8 6"/><text x="${x + CELL / 2}" y="${y + CELL / 2 + 16}" text-anchor="middle" font-family="sans-serif" font-size="44" font-weight="700" fill="#F237A1">?</text></g>`;
}

/** Sel berjajar mendatar; sel null menjadi kotak tanya, seps mengisi celah (misalnya ":"). */
function rowSvg(row: (Cell | null)[], seps: string[] = []): string {
  const gap = 34;
  const width = row.length * CELL + row.length * gap;
  let inner = "";
  row.forEach((cell, i) => {
    const x = gap / 2 + i * (CELL + gap);
    inner += cell ? cellSvg(cell, x, 8, `h${i}`) : blankSvg(x, 8);
    const sep = seps[i];
    if (sep) {
      inner += `<text x="${x + CELL + gap / 2}" y="${8 + CELL / 2 + 10}" text-anchor="middle" font-family="sans-serif" font-size="30" font-weight="700" fill="${INK}">${sep}</text>`;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${CELL + 16}" viewBox="0 0 ${width} ${CELL + 16}">${inner}</svg>`;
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
        ? blankSvg(x, y)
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
      "Setiap baris memakai satu bentuk yang sama (lingkaran, segitiga, persegi), dan dari kiri ke kanan jumlahnya satu, dua, lalu tiga. Baris ketiga berisi persegi, jadi kotak terakhir berisi tiga persegi kosong.",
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

/** Lima opsi gambar; posisi kunci digeser per soal (shift) supaya tidak selalu di huruf yang sama. */
function cellOptions(answer: Cell, distractors: Cell[], shift: number): Option[] {
  const order = [...distractors];
  order.splice(shift % 5, 0, answer);
  return order.map((cell, i) => ({
    key: KEYS[i]! as string,
    text: `Gambar ${KEYS[i]!}`,
    figureSvg: optionSvg(cell, `o${i}`),
    points: cell === answer ? 5 : 0,
  }));
}

const matriks: Question[] = matrixSpecs.map(({ slug, stem, grid, answer, distractors, explanation }, n) => ({
  slug,
  stem,
  figureSvg: matrixSvg(grid),
  explanation,
  options: cellOptions(answer, distractors, n * 2 + 1),
}));

// ---- Figural Serial: empat gambar berurutan, cari gambar kelima ----
type RowSpec = { slug: string; stem: string; row: Cell[]; answer: Cell; distractors: Cell[]; explanation: string };
const panah = (rot: Cell["rot"], over: Partial<Cell> = {}) => c({ shape: "panah", rot, ...over });

const serialSpecs: RowSpec[] = [
  {
    slug: "tiu-figural-serial-1",
    stem: "Perhatikan urutan gambar di atas. Gambar mana yang tepat untuk kotak bertanda tanya?",
    row: [panah(0), panah(90), panah(180), panah(270)],
    answer: panah(0),
    distractors: [panah(90), panah(180), panah(270), panah(0, { count: 2 })],
    explanation:
      "Panah berputar 90 derajat searah jarum jam di setiap langkah: atas, kanan, bawah, kiri. Langkah berikutnya kembali menunjuk ke atas.",
  },
  {
    slug: "tiu-figural-serial-2",
    stem: "Gambar-gambar di atas tersusun menurut pola bentuk dan isian. Gambar mana yang melanjutkan urutan itu?",
    row: [
      c({ shape: "segitiga" }),
      c({ shape: "persegi", fill: "penuh" }),
      c({ shape: "lingkaran" }),
      c({ shape: "segitiga", fill: "penuh" }),
    ],
    answer: c({ shape: "persegi" }),
    distractors: [
      c({ shape: "persegi", fill: "penuh" }),
      c({ shape: "lingkaran" }),
      c({ shape: "segitiga" }),
      c({ shape: "persegi", fill: "setengah" }),
    ],
    explanation:
      "Bentuknya berulang segitiga, persegi, lingkaran, lalu kembali ke segitiga, jadi berikutnya persegi. Isiannya berganti kosong dan penuh, jadi berikutnya kosong. Jawabannya persegi kosong.",
  },
  {
    slug: "tiu-figural-serial-3",
    stem: "Lanjutkan urutan gambar di atas. Gambar mana yang tepat mengisi kotak bertanda tanya?",
    row: [
      panah(180, { count: 2, fill: "setengah" }),
      panah(90, { count: 2, fill: "penuh" }),
      panah(0, { count: 2, fill: "setengah" }),
      panah(270, { count: 2, fill: "penuh" }),
    ],
    answer: panah(180, { count: 2, fill: "setengah" }),
    distractors: [
      panah(180, { count: 2, fill: "penuh" }),
      panah(90, { count: 2, fill: "setengah" }),
      panah(0, { count: 2, fill: "setengah" }),
      panah(180, { count: 1, fill: "setengah" }),
    ],
    explanation:
      "Panah berputar 90 derajat berlawanan arah jarum jam di setiap langkah: bawah, kanan, atas, kiri, lalu kembali ke bawah. Isiannya berganti setengah dan penuh, jadi berikutnya setengah. Jumlahnya tetap dua.",
  },
];

const serial: Question[] = serialSpecs.map(({ slug, stem, row, answer, distractors, explanation }, n) => ({
  slug,
  stem,
  figureSvg: rowSvg([...row, null]),
  explanation,
  options: cellOptions(answer, distractors, n * 2 + 2),
}));

// ---- Figural Analogi: A : B = C : ?, perubahan A ke B diterapkan pada C ----
const analogiSpecs: RowSpec[] = [
  {
    slug: "tiu-figural-analogi-1",
    stem: "Gambar pertama berhubungan dengan gambar kedua. Gambar mana yang berhubungan dengan gambar ketiga dengan cara yang sama?",
    row: [panah(0), panah(90), panah(180)],
    answer: panah(270),
    distractors: [panah(90), panah(0), panah(180), panah(270, { fill: "penuh" })],
    explanation:
      "Dari gambar pertama ke kedua, panah berputar 90 derajat searah jarum jam (atas menjadi kanan). Panah ketiga menunjuk ke bawah, jadi setelah diputar ia menunjuk ke kiri.",
  },
  {
    slug: "tiu-figural-analogi-2",
    stem: "Perhatikan hubungan pasangan gambar di atas. Gambar mana yang melengkapi pasangan kedua?",
    row: [c({ shape: "lingkaran" }), c({ shape: "lingkaran", count: 2, fill: "penuh" }), c({ shape: "segitiga" })],
    answer: c({ shape: "segitiga", count: 2, fill: "penuh" }),
    distractors: [
      c({ shape: "segitiga", count: 2 }),
      c({ shape: "segitiga", fill: "penuh" }),
      c({ shape: "lingkaran", count: 2, fill: "penuh" }),
      c({ shape: "segitiga", count: 3, fill: "penuh" }),
    ],
    explanation:
      "Lingkaran kosong berubah menjadi dua lingkaran penuh: jumlahnya bertambah satu dan isinya menjadi penuh. Perubahan yang sama pada segitiga kosong menghasilkan dua segitiga penuh.",
  },
  {
    slug: "tiu-figural-analogi-3",
    stem: "Terapkan hubungan pasangan pertama pada gambar ketiga. Gambar mana yang tepat untuk kotak bertanda tanya?",
    row: [
      c({ shape: "persegi", count: 3, fill: "setengah" }),
      c({ shape: "persegi", fill: "setengah" }),
      c({ shape: "lingkaran", count: 3, fill: "setengah" }),
    ],
    answer: c({ shape: "lingkaran", fill: "setengah" }),
    distractors: [
      c({ shape: "lingkaran", count: 2, fill: "setengah" }),
      c({ shape: "persegi", fill: "setengah" }),
      c({ shape: "lingkaran", fill: "penuh" }),
      c({ shape: "lingkaran", count: 3, fill: "setengah" }),
    ],
    explanation:
      "Tiga persegi berubah menjadi satu persegi: jumlahnya berkurang dua, sedangkan bentuk dan isiannya tetap. Tiga lingkaran setengah isi berubah dengan cara yang sama menjadi satu lingkaran setengah isi.",
  },
];

const analogi: Question[] = analogiSpecs.map(({ slug, stem, row, answer, distractors, explanation }, n) => ({
  slug,
  stem,
  figureSvg: rowSvg([...row, null], [":", "=", ":"]),
  explanation,
  options: cellOptions(answer, distractors, n * 2 + 3),
}));

const files: File[] = [
  {
    section: "TIU",
    topic: "Figural Serial",
    status: "published",
    questions: serial,
  },
  {
    section: "TIU",
    topic: "Figural Analogi",
    status: "published",
    questions: analogi,
  },
  {
    section: "TIU",
    topic: "Figural Matriks",
    status: "published",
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
