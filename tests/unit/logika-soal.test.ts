import { describe, expect, it } from "vitest";
import { loadQuestionFiles } from "@/lib/exam/content";
import logika from "../fixtures/logika-soal.json";

/**
 * Jawaban soal TIU di paket-2 dan seterusnya dibuktikan dengan mencoba semua kemungkinan.
 * Rumus di fixtures/logika-soal.json ditulis terpisah dari penanda kunci, jadi salah satu
 * yang keliru akan ketahuan. Jenis rumus:
 *   set A,B,C | all A B; some A B; no A B; not A B   himpunan tak kosong ("not": sebagian A bukan B)
 *   prop p,q | ekspresi; ekspresi                    logika proposisi
 *   perm! / perm? A,B,C | A<B; ...                   urutan 1..n; "!" pasti benar, "?" mungkin benar
 *   sub3! / sub3? A,B,C,D | ...                      memilih 3 anggota
 *   num ekspresi                                     angka pada kunci sama dengan hasil hitung
 *   rel P=..;Q=..                                    tepat satu hubungan benar
 *   var x=a..b | P=..;Q=..                           hubungan berlaku untuk semua x; "U" = tidak dapat ditentukan
 */
type Env = Record<string, number | boolean>;

const hitung = (rumus: string, env: Env): unknown =>
  new Function(...Object.keys(env), `return (${rumus});`)(...Object.values(env));

const pecah = (s: string) => s.split(";").map((x) => x.trim()).filter(Boolean);

function permutasi(n: number): number[][] {
  if (n === 0) return [[]];
  return permutasi(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n, ...p.slice(i)]));
}

/** Kalimat berkuantor dinilai pada satu dunia: daftar jenis anggota yang ada. */
function himpunan(kalimat: string, dunia: Env[]): boolean {
  const [jenis, a, b] = kalimat.split(" ") as [string, string, string];
  const A = dunia.filter((x) => x[a]);
  if (jenis === "all") return A.every((x) => x[b]);
  if (jenis === "some") return A.some((x) => x[b]);
  if (jenis === "no") return !A.some((x) => x[b]);
  if (jenis === "not") return A.some((x) => !x[b]);
  throw new Error(`kalimat tidak dikenal: ${kalimat}`);
}

function boolEnvs(nama: string[]): Env[] {
  return Array.from({ length: 2 ** nama.length }, (_, m) => Object.fromEntries(nama.map((x, i) => [x, Boolean((m >> i) & 1)])));
}

function angka(teks: string): number {
  const m = /-?\d[\d.]*(,\d+)?(\/\d+)?/.exec(teks.replace("−", "-"));
  if (!m) throw new Error(`tidak ada angka di "${teks}"`);
  const [atas, bawah] = m[0].replaceAll(".", "").replace(",", ".").split("/").map(Number);
  return bawah ? atas! / bawah : atas!;
}

/** Indeks opsi yang benar menurut rumus. */
function benar(rumus: string, opsi: string[], teks: string[]): number[] {
  const [jenis, ...sisa] = rumus.split(" ");
  const isi = sisa.join(" ");
  const indeks = (cek: (f: string, i: number) => boolean) => opsi.flatMap((f, i) => (cek(f, i) ? [i] : []));

  if (jenis === "num") {
    const nilai = hitung(isi, {}) as number;
    return indeks((_, i) => Math.abs(angka(teks[i]!) - nilai) < 1e-9);
  }
  if (jenis === "rel" || jenis === "var") {
    const [rentang, definisi] = jenis === "var" ? isi.split(" | ") : ["x=0..0", isi];
    const [, awal, akhir] = /x=(-?\d+)\.\.(-?\d+)/.exec(rentang!)!;
    const dunia: Env[] = [];
    for (let x = Number(awal); x <= Number(akhir); x++) {
      const env: Env = { x };
      for (const d of pecah(definisi!)) env[d[0]!] = hitung(d.slice(2), { x }) as number;
      dunia.push(env);
    }
    const tetap = indeks((f) => f !== "U" && dunia.every((e) => hitung(f, e)));
    return tetap.length ? tetap : indeks((f) => f === "U");
  }

  const [namaRaw, syaratRaw] = isi.split(" | ");
  const nama = namaRaw!.split(",").map((x) => x.trim());
  const syarat = pecah(syaratRaw!);
  if (jenis === "set") {
    const anggota = boolEnvs(nama);
    const dunia = Array.from({ length: 2 ** anggota.length }, (_, m) => anggota.filter((_, i) => (m >> i) & 1)).filter(
      (d) => nama.every((x) => d.some((y) => y[x])) && syarat.every((s) => himpunan(s, d)),
    );
    expect(dunia.length, "premis harus konsisten").toBeGreaterThan(0);
    return indeks((f) => dunia.every((d) => himpunan(f, d)));
  }

  const calon =
    jenis === "prop"
      ? boolEnvs(nama)
      : jenis!.startsWith("perm")
        ? permutasi(nama.length).map((p) => Object.fromEntries(nama.map((x, i) => [x, p[i]!])))
        : boolEnvs(nama).filter((e) => Object.values(e).filter(Boolean).length === Number(jenis![3]));
  const dunia = calon.filter((e) => syarat.every((s) => hitung(s, e)));
  expect(dunia.length, "syarat harus bisa dipenuhi").toBeGreaterThan(0);
  return indeks((f) => (jenis!.endsWith("?") ? dunia.some((e) => hitung(f, e)) : dunia.every((e) => hitung(f, e))));
}

const WAJIB = ["Silogisme", "Penalaran Analitis", "Berhitung", "Deret Angka", "Perbandingan Kuantitatif", "Soal Cerita"];
const soal = loadQuestionFiles()
  .filter((f) => f.paket !== "paket-1" && WAJIB.includes(f.data.topic))
  .flatMap((f) => f.data.questions);

describe("logika soal TIU: tepat satu opsi benar dan opsi itu kuncinya", () => {
  it.each(soal)("$slug", ({ slug, options }) => {
    const spec = (logika as Record<string, { rumus: string; opsi: string[] }>)[slug];
    expect(spec, `${slug} belum punya rumus`).toBeDefined();
    const hasil = benar(spec!.rumus, spec!.opsi, options.map((o) => o.text));
    expect(hasil.map((i) => options[i]!.key)).toEqual(options.filter((o) => o.points === 5).map((o) => o.key));
  });
});
