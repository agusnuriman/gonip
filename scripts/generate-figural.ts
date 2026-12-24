/**
 * Generator TIU Figural untuk semua paket: Serial (3), Analogi (3), Matriks (3) per paket.
 * Paket-1 ditulis satu per satu; paket berikutnya diturunkan dari tabel aturan di PAKET_BARU.
 * Tiap sel ditandai data-* agar tes bisa menurunkan jawaban sendiri.
 * Tepat satu opsi memenuhi aturan.
 * Jalankan: node node_modules\tsx\dist\cli.mjs scripts/generate-figural.ts
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT = path.resolve(process.cwd(), "content/questions");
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
  status: "draft" | "published";
  questions: Question[];
};

// ---- Sel bergambar bersama untuk Serial, Analogi, dan Matriks ----
// Tiap sel ditandai data-* agar tes bisa menurunkan jawaban tanpa membaca generator.
type Cell = { shape: "lingkaran" | "segitiga" | "persegi" | "panah" | "bintang" | "segienam" | "belahketupat"; count: 1 | 2 | 3; fill: "kosong" | "setengah" | "penuh"; rot: 0 | 90 | 180 | 270 };
const INK = "#2C40A7";
const CELL = 96;

/** Titik-titik poligon beraturan (atau bintang bila dalam < 1), puncak di atas. */
function polygon(cx: number, cy: number, r: number, n: number, dalam = 1): string {
  const total = dalam < 1 ? n * 2 : n;
  return Array.from({ length: total }, (_, i) => {
    const a = (i / total) * Math.PI * 2 - Math.PI / 2;
    const k = dalam < 1 && i % 2 ? r * dalam : r;
    return `${(cx + Math.cos(a) * k).toFixed(1)},${(cy + Math.sin(a) * k).toFixed(1)}`;
  }).join(" ");
}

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
          : cell.shape === "bintang"
            ? `<polygon points="${polygon(cx, cy, s * 1.1, 5, 0.45)}" ${attrs}/>`
            : cell.shape === "segienam"
              ? `<polygon points="${polygon(cx, cy, s, 6)}" ${attrs}/>`
              : cell.shape === "belahketupat"
                ? `<polygon points="${cx},${cy - s} ${cx + s * 0.7},${cy} ${cx},${cy + s} ${cx - s * 0.7},${cy}" ${attrs}/>`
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
  for (let i = 0; i < cell.count; i++) shapes += shapeSvg(cell, first + i * step, y + CELL / 2, s, `${id}-${i}`);
  // Setengah kiri tiap bentuk, jadi dua atau tiga bentuk sama-sama tampak terisi setengah.
  const clip =
    cell.fill === "setengah"
      ? Array.from({ length: cell.count }, (_, i) => {
          const cx = first + i * step;
          return `<clipPath id="${id}-${i}"><rect x="${cx - s * 1.2}" y="${y}" width="${s * 1.2}" height="${CELL}"/></clipPath>`;
        }).join("")
      : "";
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

// ---- Paket baru: soal diturunkan dari aturan, jadi kunci dan pengecoh dihitung kode ----
type Attr = keyof Cell;
type Nilai = Cell[Attr];
/** Baris: tetap per baris. Kolom: tetap per kolom. Latin/Latin2: tiap baris memuat ketiga nilai sekali. */
type Mode = "baris" | "kolom" | "latin" | "latin2";
type Aturan = Partial<Record<Attr, readonly Nilai[]>>;
type PaketFigural = {
  status: File["status"];
  /** Nilai berulang per langkah; rot memakai [awal, putaran per langkah]. */
  serial: { tetap?: Partial<Cell>; ulang: Aturan; putar?: [number, number] }[];
  analogi: { A: Partial<Cell>; B: Partial<Cell>; C: Partial<Cell> }[];
  matriks: { tetap?: Partial<Cell>; pola: Partial<Record<Attr, [Mode, readonly [Nilai, Nilai, Nilai]]>> }[];
};

const NAMA: Record<string, string> = {
  lingkaran: "lingkaran", segitiga: "segitiga", persegi: "persegi", panah: "panah", bintang: "bintang",
  segienam: "segi enam", belahketupat: "belah ketupat", kosong: "kosong", setengah: "terisi setengah", penuh: "terisi penuh",
};
const ANGKA = ["", "satu", "dua", "tiga"];
const ARAH: Record<number, string> = { 0: "atas", 90: "kanan", 180: "bawah", 270: "kiri" };
const sebut = (attr: Attr, v: Nilai) =>
  attr === "count" ? ANGKA[v as number]! : attr === "rot" ? `arah ${ARAH[v as number]}` : NAMA[v as string]!;
const daftar = (kata: string[]) => (kata.length < 2 ? kata.join("") : `${kata.slice(0, -1).join(", ")} dan ${kata.at(-1)}`);
const LABEL: Record<Attr, string> = { shape: "Bentuk", count: "Jumlah", fill: "Isian", rot: "Arah panah" };
const lukis = (x: Cell) =>
  `${ANGKA[x.count]} ${NAMA[x.shape]} ${NAMA[x.fill]}${x.shape === "panah" ? ` yang menunjuk ${sebut("rot", x.rot)}` : ""}`;
const putaran = (n: number) => (((n % 360) + 360) % 360) as Cell["rot"];

const SEMUA: { [K in Attr]: readonly Cell[K][] } = {
  shape: ["lingkaran", "bintang", "persegi", "segienam", "segitiga", "belahketupat"],
  count: [1, 2, 3],
  fill: ["kosong", "setengah", "penuh"],
  rot: [0, 90, 180, 270],
};

/** Empat pengecoh: jawaban dengan satu sifat diganti, bergilir antarsifat yang memang diuji. */
function pengecoh(answer: Cell, diuji: Attr[], muncul: Cell[]): Cell[] {
  const attrs = [...diuji, ...(["fill", "count"] as Attr[]).filter((a) => !diuji.includes(a))];
  const pilihan = attrs.map((attr) => {
    const ada = SEMUA[attr].filter((v) => muncul.some((m) => m[attr] === v));
    const sisa = attr === "shape" ? [] : SEMUA[attr].filter((v) => !ada.includes(v as never));
    return [...ada, ...sisa].filter((v) => v !== answer[attr]).map((v) => ({ ...answer, [attr]: v }) as Cell);
  });
  const hasil: Cell[] = [];
  for (let i = 0; hasil.length < 4 && i < 6; i++) for (const p of pilihan) if (p[i] && hasil.length < 4) hasil.push(p[i]!);
  if (hasil.length !== 4) throw new Error("pengecoh kurang dari empat");
  return hasil;
}

const STEM = {
  serial: [
    "Perhatikan urutan gambar di atas. Gambar mana yang tepat untuk kotak bertanda tanya?",
    "Urutan gambar di atas mengikuti lebih dari satu pola. Gambar mana yang melanjutkannya?",
    "Tentukan gambar yang melengkapi urutan di atas.",
  ],
  analogi: [
    "Perubahan dari gambar pertama ke gambar kedua diterapkan pada gambar ketiga. Gambar mana hasilnya?",
    "Pasangan gambar pertama dan pasangan gambar kedua memiliki hubungan yang sama. Gambar mana yang melengkapinya?",
    "Gambar mana yang tepat mengisi kotak bertanda tanya sehingga kedua pasangan setara?",
  ],
  matriks: [
    "Perhatikan pola menurut baris dan menurut kolom pada matriks di atas. Gambar mana yang mengisi kotak bertanda tanya?",
    "Beberapa sifat gambar pada matriks di atas berubah dengan aturan yang berbeda. Gambar mana yang melengkapinya?",
    "Tentukan gambar yang tepat untuk melengkapi matriks di atas.",
  ],
};

function buatPaket(n: number, p: PaketFigural): File[] {
  const shift = (jenis: number, i: number) => n + jenis * 2 + i * 3;
  const file = (topic: string, questions: Question[]): File => ({ section: "TIU", topic, status: p.status, questions });

  const serial = p.serial.map(({ tetap = {}, ulang, putar }, i): Question => {
    const sel = [0, 1, 2, 3, 4].map((k) => {
      const berubah = Object.fromEntries(Object.entries(ulang).map(([a, v]) => [a, v![k % v!.length]]));
      return c({ ...tetap, ...berubah, ...(putar ? { shape: "panah", rot: putaran(putar[0] + putar[1] * k) } : {}) } as Partial<Cell>);
    });
    const answer = sel[4]!;
    const diuji = [...(putar ? (["rot"] as Attr[]) : []), ...(Object.keys(ulang) as Attr[])];
    const alasan = [
      ...(putar
        ? [`Panah berputar ${Math.abs(putar[1])} derajat ${Math.abs(putar[1]) === 180 ? "" : putar[1] > 0 ? "searah jarum jam " : "berlawanan arah jarum jam "}di setiap langkah, jadi berikutnya menunjuk ${sebut("rot", answer.rot)}.`]
        : []),
      ...Object.entries(ulang).map(([a, v]) => `${LABEL[a as Attr]} berulang dengan urutan ${v!.map((x) => sebut(a as Attr, x!)).join(", ")}, jadi berikutnya ${sebut(a as Attr, answer[a as Attr])}.`),
    ];
    return {
      slug: `tiu-figural-serial-p${n}-${i + 1}`,
      stem: STEM.serial[i]!,
      figureSvg: rowSvg([...sel.slice(0, 4), null]),
      explanation: `${alasan.join(" ")} Jawabannya ${lukis(answer)}.`,
      options: cellOptions(answer, pengecoh(answer, diuji, sel), shift(0, i)),
    };
  });

  const analogi = p.analogi.map((spec, i): Question => {
    const [A, B, C] = [c(spec.A), c({ ...spec.A, ...spec.B }), c({ ...spec.A, ...spec.C })];
    const diuji = (Object.keys(spec.B) as Attr[]).filter((a) => A[a] !== B[a]);
    const answer = { ...C } as Cell;
    const alasan = diuji.map((a) => {
      if (a === "count") {
        const d = B.count - A.count;
        answer.count = (C.count + d) as Cell["count"];
        return `jumlahnya ${d > 0 ? "bertambah" : "berkurang"} ${ANGKA[Math.abs(d)]}`;
      }
      if (a === "rot") {
        const d = putaran(B.rot - A.rot);
        answer.rot = putaran(C.rot + d);
        return `arahnya berputar ${d === 270 ? "90 derajat berlawanan arah jarum jam" : d === 180 ? "180 derajat" : "90 derajat searah jarum jam"}`;
      }
      Object.assign(answer, { [a]: B[a] });
      return `${LABEL[a].toLowerCase()}nya berubah dari ${sebut(a, A[a])} menjadi ${sebut(a, B[a])}`;
    });
    return {
      slug: `tiu-figural-analogi-p${n}-${i + 1}`,
      stem: STEM.analogi[i]!,
      figureSvg: rowSvg([A, B, C, null], [":", "=", ":"]),
      explanation: `Dari gambar pertama ke gambar kedua, ${daftar(alasan)}. Perubahan yang sama pada gambar ketiga menghasilkan ${lukis(answer)}.`,
      options: cellOptions(answer, pengecoh(answer, diuji, [A, B, C]), shift(1, i)),
    };
  });

  const matriks = p.matriks.map(({ tetap = {}, pola }, i): Question => {
    const indeks: Record<Mode, (r: number, k: number) => number> = {
      baris: (r) => r,
      kolom: (_, k) => k,
      latin: (r, k) => (r + k) % 3,
      latin2: (r, k) => (r + 2 * k) % 3,
    };
    const aturan = Object.entries(pola) as [Attr, [Mode, readonly Nilai[]]][];
    const grid = [0, 1, 2].flatMap((r) =>
      [0, 1, 2].map((k) => c({ ...tetap, ...Object.fromEntries(aturan.map(([a, [m, v]]) => [a, v[indeks[m](r, k)]])) } as Partial<Cell>)),
    );
    const answer = grid[8]!;
    const alasan = aturan.map(([a, [m, v]]) => {
      const x = sebut(a, answer[a]);
      if (m === "baris") return `${LABEL[a]} tetap dalam satu baris, dan baris ketiga memakai ${x}.`;
      if (m === "kolom") return `${LABEL[a]} mengikuti kolom, dan kolom kanan memakai ${x}.`;
      return `${LABEL[a]} dalam setiap baris memuat ${daftar(v.map((y) => sebut(a, y)))} masing-masing sekali, dan baris ketiga belum memuat ${x}.`;
    });
    return {
      slug: `tiu-figural-matriks-p${n}-${i + 1}`,
      stem: STEM.matriks[i]!,
      figureSvg: matrixSvg(grid),
      explanation: `${alasan.join(" ")} Jawabannya ${lukis(answer)}.`,
      options: cellOptions(answer, pengecoh(answer, aturan.map(([a]) => a), grid), shift(2, i)),
    };
  });

  return [file("Figural Serial", serial), file("Figural Analogi", analogi), file("Figural Matriks", matriks)];
}

const PAKET_BARU: Record<number, PaketFigural> = {
  2: {
    status: "published",
    serial: [
      { ulang: { shape: ["bintang", "segienam", "belahketupat"], fill: ["penuh", "kosong"] } },
      { putar: [0, -90], ulang: { fill: ["kosong", "setengah", "penuh"] } },
      { tetap: { count: 3 }, ulang: { shape: ["persegi", "segitiga"], fill: ["setengah", "penuh", "kosong"] } },
    ],
    analogi: [
      { A: { shape: "panah" }, B: { rot: 180, fill: "penuh" }, C: { rot: 90 } },
      { A: { shape: "bintang", fill: "setengah" }, B: { count: 2, fill: "penuh" }, C: { shape: "segienam", count: 2 } },
      { A: { shape: "persegi" }, B: { shape: "belahketupat", fill: "penuh" }, C: { count: 3 } },
    ],
    matriks: [
      { pola: { shape: ["latin", ["bintang", "lingkaran", "segienam"]], count: ["baris", [1, 2, 3]] } },
      { tetap: { shape: "panah" }, pola: { rot: ["kolom", [0, 90, 270]], fill: ["latin", ["kosong", "penuh", "setengah"]] } },
      { pola: { shape: ["baris", ["belahketupat", "bintang", "persegi"]], fill: ["latin", ["penuh", "setengah", "kosong"]], count: ["kolom", [3, 2, 1]] } },
    ],
  },
  3: {
    status: "published",
    serial: [
      { putar: [0, 180], ulang: { fill: ["penuh", "setengah", "kosong"] } },
      { tetap: { count: 2 }, ulang: { shape: ["segitiga", "bintang", "lingkaran"], fill: ["setengah", "kosong"] } },
      { tetap: { count: 2 }, putar: [90, 90], ulang: { fill: ["penuh", "setengah"] } },
    ],
    analogi: [
      { A: { shape: "panah" }, B: { rot: 270, count: 2 }, C: { rot: 180, count: 2 } },
      { A: { shape: "segienam", count: 3, fill: "penuh" }, B: { count: 1, fill: "kosong" }, C: { shape: "bintang" } },
      { A: { shape: "lingkaran", fill: "setengah" }, B: { shape: "bintang", count: 2 }, C: { count: 2, fill: "penuh" } },
    ],
    matriks: [
      { tetap: { fill: "penuh" }, pola: { shape: ["kolom", ["segitiga", "segienam", "bintang"]], count: ["latin", [1, 3, 2]] } },
      { tetap: { shape: "panah" }, pola: { rot: ["latin", [0, 90, 180]], count: ["kolom", [1, 2, 3]] } },
      { pola: { shape: ["latin", ["persegi", "bintang", "belahketupat"]], fill: ["latin2", ["kosong", "setengah", "penuh"]] } },
    ],
  },
  4: {
    status: "published",
    serial: [
      { ulang: { shape: ["segienam", "bintang"], fill: ["penuh", "setengah", "kosong"] } },
      { putar: [180, -90], ulang: { fill: ["setengah", "penuh"] } },
      { tetap: { count: 2 }, ulang: { shape: ["belahketupat", "persegi", "segienam"], fill: ["setengah", "penuh"] } },
    ],
    analogi: [
      { A: { shape: "panah", rot: 180, fill: "setengah" }, B: { rot: 270, fill: "kosong" }, C: { rot: 270 } },
      { A: { shape: "segitiga", count: 3 }, B: { shape: "segienam", count: 2 }, C: { count: 2, fill: "penuh" } },
      { A: { shape: "belahketupat" }, B: { count: 3, fill: "setengah" }, C: { shape: "persegi" } },
    ],
    matriks: [
      { tetap: { shape: "bintang" }, pola: { count: ["latin", [2, 1, 3]], fill: ["baris", ["kosong", "penuh", "setengah"]] } },
      { pola: { shape: ["latin", ["lingkaran", "belahketupat", "segienam"]], count: ["latin2", [1, 2, 3]] } },
      { tetap: { shape: "panah" }, pola: { rot: ["baris", [90, 0, 180]], fill: ["kolom", ["penuh", "kosong", "setengah"]], count: ["latin", [1, 2, 3]] } },
    ],
  },
  5: {
    status: "published",
    serial: [
      { tetap: { count: 3 }, putar: [270, 90], ulang: { fill: ["penuh", "kosong", "setengah"] } },
      { tetap: { count: 3 }, ulang: { shape: ["lingkaran", "belahketupat", "bintang"], fill: ["kosong", "setengah"] } },
      { tetap: { count: 2 }, putar: [90, 180], ulang: { fill: ["setengah", "penuh", "kosong"] } },
    ],
    analogi: [
      { A: { shape: "panah", rot: 90, count: 3, fill: "penuh" }, B: { rot: 270, count: 2 }, C: { rot: 0, count: 2 } },
      { A: { shape: "bintang", count: 2, fill: "penuh" }, B: { shape: "persegi", fill: "setengah" }, C: { count: 1 } },
      { A: { shape: "segienam", fill: "penuh" }, B: { count: 2, fill: "kosong" }, C: { shape: "lingkaran", count: 2 } },
    ],
    matriks: [
      { pola: { shape: ["latin", ["segitiga", "segienam", "lingkaran"]], count: ["latin2", [3, 1, 2]], fill: ["kolom", ["setengah", "kosong", "penuh"]] } },
      { tetap: { shape: "panah", count: 2 }, pola: { rot: ["latin", [90, 180, 270]], fill: ["baris", ["penuh", "setengah", "kosong"]] } },
      { pola: { shape: ["baris", ["bintang", "belahketupat", "segienam"]], count: ["latin", [2, 3, 1]], fill: ["latin2", ["penuh", "kosong", "setengah"]] } },
    ],
  },
  6: {
    status: "published",
    serial: [
      { putar: [270, -90], ulang: { fill: ["penuh", "setengah", "kosong"] } },
      { tetap: { count: 2 }, ulang: { shape: ["lingkaran", "segienam"], fill: ["kosong", "penuh", "setengah"] } },
      { tetap: { count: 3 }, ulang: { shape: ["persegi", "bintang", "segitiga"], fill: ["penuh", "setengah"] } },
    ],
    analogi: [
      { A: { shape: "panah", rot: 270, count: 2 }, B: { rot: 0, count: 3 }, C: { rot: 90, count: 1, fill: "setengah" } },
      { A: { shape: "belahketupat", count: 3, fill: "setengah" }, B: { shape: "lingkaran", count: 1 }, C: { fill: "penuh" } },
      { A: { shape: "segitiga", fill: "kosong" }, B: { shape: "bintang", fill: "setengah" }, C: { count: 2 } },
    ],
    matriks: [
      { pola: { shape: ["kolom", ["segienam", "belahketupat", "lingkaran"]], fill: ["latin", ["setengah", "kosong", "penuh"]], count: ["baris", [2, 1, 3]] } },
      { tetap: { shape: "panah" }, pola: { rot: ["latin2", [180, 270, 0]], count: ["latin", [3, 1, 2]] } },
      { tetap: { count: 2 }, pola: { shape: ["latin2", ["bintang", "segitiga", "segienam"]], fill: ["baris", ["kosong", "penuh", "setengah"]] } },
    ],
  },
  7: {
    status: "published",
    serial: [
      { ulang: { shape: ["belahketupat", "lingkaran"], fill: ["setengah", "kosong", "penuh"] } },
      { tetap: { count: 3 }, putar: [180, 90], ulang: { fill: ["kosong", "penuh"] } },
      { tetap: { count: 2 }, ulang: { shape: ["segienam", "segitiga", "persegi"], fill: ["penuh", "kosong"] } },
    ],
    analogi: [
      { A: { shape: "panah", rot: 0, fill: "penuh" }, B: { rot: 90, fill: "setengah" }, C: { rot: 270, count: 3 } },
      { A: { shape: "persegi", count: 1, fill: "setengah" }, B: { count: 3, fill: "kosong" }, C: { shape: "lingkaran" } },
      { A: { shape: "bintang", count: 3 }, B: { shape: "belahketupat", count: 2 }, C: { count: 2, fill: "setengah" } },
    ],
    matriks: [
      { tetap: { fill: "setengah" }, pola: { shape: ["latin", ["persegi", "segienam", "segitiga"]], count: ["kolom", [1, 3, 2]] } },
      { tetap: { shape: "panah" }, pola: { rot: ["baris", [270, 90, 0]], count: ["latin", [2, 3, 1]], fill: ["latin2", ["penuh", "kosong", "setengah"]] } },
      { pola: { shape: ["kolom", ["bintang", "lingkaran", "belahketupat"]], fill: ["baris", ["setengah", "kosong", "penuh"]], count: ["latin", [1, 2, 3]] } },
    ],
  },
  8: {
    status: "published",
    serial: [
      { tetap: { count: 2 }, putar: [0, 180], ulang: { fill: ["setengah", "kosong", "penuh"] } },
      { tetap: { count: 3 }, ulang: { shape: ["segitiga", "belahketupat"], fill: ["penuh", "kosong", "setengah"] } },
      { ulang: { shape: ["lingkaran", "persegi", "bintang"], fill: ["kosong", "penuh"] } },
    ],
    analogi: [
      { A: { shape: "panah", rot: 90, count: 1 }, B: { rot: 270, count: 3 }, C: { rot: 0, count: 1, fill: "penuh" } },
      { A: { shape: "segienam", count: 2, fill: "kosong" }, B: { shape: "segitiga", fill: "penuh" }, C: { count: 1 } },
      { A: { shape: "lingkaran", count: 3, fill: "penuh" }, B: { count: 2, fill: "setengah" }, C: { shape: "belahketupat", count: 2 } },
    ],
    matriks: [
      { tetap: { shape: "segienam" }, pola: { count: ["latin2", [1, 2, 3]], fill: ["latin", ["penuh", "setengah", "kosong"]] } },
      { pola: { shape: ["baris", ["segitiga", "lingkaran", "bintang"]], count: ["latin2", [3, 1, 2]], fill: ["kolom", ["kosong", "penuh", "setengah"]] } },
      { tetap: { shape: "panah", fill: "penuh" }, pola: { rot: ["latin", [0, 270, 90]], count: ["baris", [3, 1, 2]] } },
    ],
  },
  9: {
    status: "published",
    serial: [
      { tetap: { count: 2 }, putar: [270, 90], ulang: { fill: ["kosong", "setengah", "penuh"] } },
      { tetap: { count: 3 }, ulang: { shape: ["bintang", "lingkaran", "segienam"], fill: ["setengah", "penuh"] } },
      { ulang: { shape: ["persegi", "belahketupat"], fill: ["kosong", "setengah", "penuh"] } },
    ],
    analogi: [
      { A: { shape: "panah", rot: 180, count: 3, fill: "kosong" }, B: { rot: 90, count: 2 }, C: { rot: 0, count: 3, fill: "setengah" } },
      { A: { shape: "belahketupat", count: 2, fill: "penuh" }, B: { shape: "segienam", fill: "kosong" }, C: { count: 3 } },
      { A: { shape: "bintang", count: 1, fill: "kosong" }, B: { count: 2, fill: "setengah" }, C: { shape: "persegi", count: 2 } },
    ],
    matriks: [
      { pola: { shape: ["latin2", ["lingkaran", "persegi", "bintang"]], count: ["kolom", [2, 3, 1]], fill: ["baris", ["penuh", "kosong", "setengah"]] } },
      { tetap: { shape: "panah" }, pola: { rot: ["kolom", [180, 0, 90]], fill: ["latin2", ["setengah", "penuh", "kosong"]], count: ["baris", [1, 3, 2]] } },
      { pola: { shape: ["latin", ["segitiga", "belahketupat", "persegi"]], count: ["latin2", [2, 1, 3]] } },
    ],
  },
  10: {
    status: "published",
    serial: [
      { ulang: { shape: ["segitiga", "segienam", "lingkaran"], fill: ["penuh", "setengah"] } },
      { tetap: { count: 3 }, putar: [90, -90], ulang: { fill: ["setengah", "kosong", "penuh"] } },
      { tetap: { count: 2 }, ulang: { shape: ["bintang", "persegi"], fill: ["penuh", "setengah", "kosong"] } },
    ],
    analogi: [
      { A: { shape: "panah", rot: 270, fill: "setengah" }, B: { rot: 90, fill: "penuh" }, C: { rot: 180, count: 2 } },
      { A: { shape: "segitiga", count: 1, fill: "penuh" }, B: { shape: "persegi", count: 3 }, C: { fill: "kosong" } },
      { A: { shape: "segienam", count: 3, fill: "kosong" }, B: { count: 2, fill: "penuh" }, C: { shape: "bintang" } },
    ],
    matriks: [
      { pola: { shape: ["baris", ["lingkaran", "segitiga", "belahketupat"]], fill: ["latin", ["kosong", "setengah", "penuh"]], count: ["latin2", [1, 3, 2]] } },
      { tetap: { shape: "panah", count: 3 }, pola: { rot: ["latin", [270, 0, 180]], fill: ["kolom", ["setengah", "penuh", "kosong"]] } },
      { pola: { shape: ["latin2", ["segienam", "bintang", "persegi"]], fill: ["latin", ["penuh", "kosong", "setengah"]], count: ["kolom", [3, 1, 2]] } },
    ],
  },
};

async function main() {
  const semua: [number, File[]][] = [[1, files], ...Object.entries(PAKET_BARU).map(([n, p]) => [Number(n), buatPaket(Number(n), p)] as [number, File[]])];
  for (const [n, isi] of semua) {
    const dir = path.join(OUT, `paket-${n}`);
    await mkdir(dir, { recursive: true });
    for (const file of isi) {
      await writeFile(path.join(dir, FILE_NAMES[file.topic]!), `${JSON.stringify(file, null, 2)}\n`, "utf8");
    }
    console.log(`paket-${n}: ${isi.reduce((t, f) => t + f.questions.length, 0)} soal figural`);
  }
}

void main();
