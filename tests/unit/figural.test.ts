import { describe, expect, it } from "vitest";
import { loadQuestionFiles } from "@/lib/exam/content";

const files = loadQuestionFiles();
const PAKET = [...new Set(files.map((f) => f.paket))];
const load = (paket: string, name: string) => files.find((f) => f.paket === paket && f.file === name)!.data;

const ATTRS = ["shape", "count", "fill", "rot"] as const;
type Cell = Partial<Record<(typeof ATTRS)[number], string>>;
const NUMERIC = new Set(["count", "rot"]);

/** Atribut tiap sel <g data-cell="1" ...>, urut kiri ke kanan; kotak tanya bernilai null. */
function cells(svg: string): (Cell | null)[] {
  return [...svg.matchAll(/<g data-cell="1"([^>]*)>/g)].map(([, attrs]) => {
    if (attrs!.includes("data-blank")) return null;
    const cell: Cell = {};
    for (const a of ATTRS) {
      const m = new RegExp(`data-${a}="([^"]+)"`).exec(attrs!);
      if (m) cell[a] = m[1]!;
    }
    return cell;
  });
}

const norm = (a: string, v: number) => String(a === "rot" ? ((v % 360) + 360) % 360 : v);

/** Serial: angka bertambah tetap (rot memutar), kategori berulang dengan periode terkecil. */
function nextInSeries(seq: Cell[]): Cell {
  const out: Cell = {};
  for (const a of ATTRS) {
    const vals = seq.map((c) => c[a]);
    if (vals[0] === undefined) continue;
    if (NUMERIC.has(a)) {
      const nums = vals.map(Number);
      const d = nums[1]! - nums[0]!;
      nums.forEach((n, i) => i && expect(norm(a, n - nums[i - 1]!), `${a} harus berselisih tetap`).toBe(norm(a, d)));
      out[a] = norm(a, nums.at(-1)! + d);
    } else {
      const p = [1, 2, 3].find((p) => vals.every((v, i) => i < p || v === vals[i - p]));
      expect(p, `${a} harus berulang`).toBeDefined();
      out[a] = vals[vals.length - p!];
    }
  }
  return out;
}

/** Analogi A : B = C : ?, perubahan A ke B diterapkan pada C. */
function analogy(A: Cell, B: Cell, C: Cell): Cell {
  const out: Cell = {};
  for (const a of ATTRS) {
    if (A[a] === undefined) continue;
    if (A[a] === B[a]) out[a] = C[a];
    else if (NUMERIC.has(a)) out[a] = norm(a, Number(C[a]) + Number(B[a]) - Number(A[a]));
    else {
      expect(C[a], `${a}: C harus sama dengan A agar perubahannya bisa diterapkan`).toBe(A[a]);
      out[a] = B[a];
    }
  }
  return out;
}

function verify(paket: string, name: string, solve: (grid: Cell[]) => Cell) {
  const file = load(paket, name);
  expect(file.questions).toHaveLength(3);
  for (const q of file.questions) {
    const grid = cells(q.figureSvg!);
    expect(grid.at(-1), `${q.slug}: sel terakhir kotak tanya`).toBeNull();
    expect(grid.slice(0, -1).every(Boolean)).toBe(true);
    const want = JSON.stringify(solve(grid.slice(0, -1) as Cell[]));
    const opts = q.options.map((o) => JSON.stringify(cells(o.figureSvg!)[0]));
    expect(new Set(opts).size, `${q.slug}: opsi berbeda semua`).toBe(5);
    expect(opts.filter((o) => o === want), `${q.slug}: tepat satu opsi ${want}`).toHaveLength(1);
    q.options.forEach((o, i) => expect(o.points).toBe(opts[i] === want ? 5 : 0));
    expect(q.stem, `${q.slug}: teks soal tidak membocorkan jawaban`).not.toMatch(/\d|titik/);
  }
}

describe.each(PAKET)("TIU Figural bergambar %s: tepat satu opsi memenuhi aturan", (paket) => {
  it("Figural Serial: empat gambar berurutan, cari gambar kelima", () =>
    verify(paket, "tiu-figural-serial.json", (g) => {
      expect(g).toHaveLength(4);
      return nextInSeries(g);
    }));
  it("Figural Analogi: A : B = C : ?", () =>
    verify(paket, "tiu-figural-analogi.json", (g) => {
      expect(g).toHaveLength(3);
      return analogy(g[0]!, g[1]!, g[2]!);
    }));
});
