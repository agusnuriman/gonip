import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { QuestionFile } from "@/lib/exam/question";

const CONTENT_DIR = path.resolve(process.cwd(), "content/questions/paket-1");
const KEYS = ["A", "B", "C", "D", "E"];

function load(name: string): QuestionFile {
  return JSON.parse(
    readFileSync(path.join(CONTENT_DIR, name), "utf8"),
  ) as QuestionFile;
}

// ---- Silogisme: tabel kebenaran. Tepat satu opsi merupakan konsekuensi logis premis. ----
type Env = Record<string, boolean>;

function assignments(atoms: string[]): Env[] {
  const out: Env[] = [];
  for (let mask = 0; mask < 2 ** atoms.length; mask++) {
    const env: Env = {};
    atoms.forEach((atom, i) => {
      env[atom] = ((mask >> i) & 1) === 1;
    });
    out.push(env);
  }
  return out;
}

const SIL: Record<
  string,
  {
    atoms: string[];
    premises: ((e: Env) => boolean)[];
    optionPreds: ((e: Env) => boolean)[];
  }
> = {
  // p = hari hujan, q = jalanan basah. Premis: p→q, ¬q. Kunci: ¬p.
  "tiu-silogisme-1": {
    atoms: ["p", "q"],
    premises: [(e) => !e.p || e.q, (e) => !e.q],
    optionPreds: [
      (e) => e.p,
      (e) => e.q,
      (e) => !e.p,
      (e) => e.p && e.q,
      (e) => !e.p && e.q,
    ],
  },
  // p = rajin, q = lulus, r = hadiah. Premis: p→q, q→r. Kunci: p→r.
  "tiu-silogisme-2": {
    atoms: ["p", "q", "r"],
    premises: [(e) => !e.p || e.q, (e) => !e.q || e.r],
    optionPreds: [
      (e) => !e.p || e.r,
      (e) => e.q,
      (e) => e.r,
      (e) => !e.p,
      (e) => e.p && e.r,
    ],
  },
  // p = lampu mati, q = ruangan gelap. Premis: p→q, p. Kunci: q.
  "tiu-silogisme-3": {
    atoms: ["p", "q"],
    premises: [(e) => !e.p || e.q, (e) => e.p],
    optionPreds: [
      (e) => !e.q,
      (e) => !e.p,
      (e) => !e.p || !e.q,
      (e) => e.q,
      (e) => e.p && !e.q,
    ],
  },
  // p = di kantor, q = di rumah. Premis: p∨q, ¬q. Kunci: p.
  "tiu-silogisme-4": {
    atoms: ["p", "q"],
    premises: [(e) => e.p || e.q, (e) => !e.q],
    optionPreds: [
      (e) => e.q,
      (e) => e.p,
      (e) => !e.p,
      (e) => e.p && e.q,
      (e) => !e.p && !e.q,
    ],
  },
};

// ---- Penalaran Analitis: coba semua permutasi, pastikan solusi tunggal. ----
function permutations(n: number): number[][] {
  const base = Array.from({ length: n }, (_, i) => i + 1);
  const result: number[][] = [];
  const walk = (arr: number[], k: number) => {
    if (k === arr.length) {
      result.push([...arr]);
      return;
    }
    for (let i = k; i < arr.length; i++) {
      [arr[k], arr[i]] = [arr[i]!, arr[k]!];
      walk(arr, k + 1);
      [arr[k], arr[i]] = [arr[i]!, arr[k]!];
    }
  };
  walk(base, 0);
  return result;
}

type Pos = Record<string, number>;

const ANALITIS: Record<
  string,
  { entities: string[]; constraints: ((p: Pos) => boolean)[] }
> = {
  // Urutan finis 1..4. Budi<Candra, Doni tepat setelah Candra, Adi setelah Doni.
  "tiu-analitis-1": {
    entities: ["Adi", "Budi", "Candra", "Doni"],
    constraints: [
      (p) => p.Budi! < p.Candra!,
      (p) => p.Doni === p.Candra! + 1,
      (p) => p.Adi! > p.Doni!,
    ],
  },
  // Rak kiri(1)..kanan(4). Hijau tepat kiri Biru, Merah bukan ujung, Kuning di 4.
  "tiu-analitis-2": {
    entities: ["Merah", "Biru", "Hijau", "Kuning"],
    constraints: [
      (p) => p.Hijau! + 1 === p.Biru,
      (p) => p.Merah !== 1 && p.Merah !== 4,
      (p) => p.Kuning === 4,
    ],
  },
  // Hari Senin(1)..Kamis(4). A<B, C tepat setelah A, D di 4.
  "tiu-analitis-3": {
    entities: ["A", "B", "C", "D"],
    constraints: [
      (p) => p.A! < p.B!,
      (p) => p.C === p.A! + 1,
      (p) => p.D === 4,
    ],
  },
};

// Kombinasi: pilih 3 dari 5. Eko wajib, Arif dan Bayu tidak bersama, Citra hanya bila ada Dewi.
const TIM_SYARAT: ((tim: Set<string>) => boolean)[] = [
  (tim) => tim.size === 3,
  (tim) => tim.has("Eko"),
  (tim) => !(tim.has("Arif") && tim.has("Bayu")),
  (tim) => !tim.has("Citra") || tim.has("Dewi"),
];

describe("Penalaran Analitis: kombinasi tim bersyarat", () => {
  it("tiu-analitis-4: tepat satu opsi memenuhi semua syarat dan opsi itu kuncinya", () => {
    const question = load("tiu-penalaran-analitis.json").questions.find(
      (q) => q.slug === "tiu-analitis-4",
    );
    expect(question).toBeDefined();
    const valid = question!.options.filter((option) =>
      TIM_SYARAT.every((syarat) => syarat(new Set(option.text.split(", ")))),
    );
    expect(valid).toHaveLength(1);
    question!.options.forEach((option) => {
      expect(option.points, `opsi ${option.key}`).toBe(option === valid[0] ? 5 : 0);
    });
  });
});

describe("Silogisme: tepat satu simpulan valid lewat tabel kebenaran", () => {
  const file = load("tiu-silogisme.json");

  it("memuat 4 soal", () => {
    expect(file.questions.length).toBe(4);
  });

  for (const [slug, spec] of Object.entries(SIL)) {
    it(`${slug}: hanya satu opsi merupakan konsekuensi logis`, () => {
      const question = file.questions.find((q) => q.slug === slug);
      expect(question, `${slug} tidak ditemukan`).toBeDefined();
      const models = assignments(spec.atoms).filter((env) =>
        spec.premises.every((p) => p(env)),
      );
      expect(models.length, `${slug}: premis harus konsisten`).toBeGreaterThan(
        0,
      );
      const entailed = spec.optionPreds
        .map((pred, i) => (models.every((m) => pred(m)) ? i : -1))
        .filter((i) => i >= 0);
      expect(entailed.length, `${slug}: tepat satu simpulan valid`).toBe(1);
      const index = entailed[0]!;
      question!.options.forEach((option, i) => {
        expect(option.points, `${slug} opsi ${option.key}`).toBe(
          i === index ? 5 : 0,
        );
      });
      expect(question!.options[index]!.key).toBe(KEYS[index]);
    });
  }
});

describe("Penalaran Analitis: solusi tunggal lewat semua permutasi", () => {
  const file = load("tiu-penalaran-analitis.json");

  it("memuat 4 soal", () => {
    expect(file.questions.length).toBe(4);
  });

  for (const [slug, spec] of Object.entries(ANALITIS)) {
    it(`${slug}: tepat satu susunan memenuhi semua syarat`, () => {
      const question = file.questions.find((q) => q.slug === slug);
      expect(question, `${slug} tidak ditemukan`).toBeDefined();
      const valid: Pos[] = [];
      for (const perm of permutations(spec.entities.length)) {
        const pos: Pos = {};
        spec.entities.forEach((entity, i) => {
          pos[entity] = perm[i]!;
        });
        if (spec.constraints.every((c) => c(pos))) valid.push(pos);
      }
      expect(valid.length, `${slug}: solusi harus tunggal`).toBe(1);
      const order = [...spec.entities].sort(
        (a, b) => valid[0]![a]! - valid[0]![b]!,
      );
      const expectedText = order.join(", ");
      const matched = question!.options.filter((o) => o.text === expectedText);
      expect(matched.length, `${slug}: opsi "${expectedText}" harus ada`).toBe(
        1,
      );
      question!.options.forEach((option) => {
        expect(option.points, `${slug} opsi ${option.key}`).toBe(
          option.text === expectedText ? 5 : 0,
        );
      });
    });
  }
});
