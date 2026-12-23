import { describe, expect, it } from "vitest";
import { loadQuestionFiles } from "@/lib/exam/content";

/**
 * SVG ditampilkan lewat <img src="data:...">, jadi harus XML yang sah:
 * setiap atribut bernilai dan setiap tag berpasangan. HTML lebih longgar,
 * jadi pratinjau tempel-langsung tidak menangkap kesalahan ini.
 */
function xmlProblems(svg: string): string[] {
  const problems: string[] = [];
  const stack: string[] = [];
  for (const [, close, name, rest, selfClose] of svg.matchAll(/<(\/?)([\w:-]+)([^>]*?)(\/?)>/g)) {
    if (close) {
      if (stack.pop() !== name) problems.push(`tag penutup </${name}> tidak berpasangan`);
      continue;
    }
    if (!/^(\s+[\w:-]+="[^"<]*")*\s*$/.test(rest!)) problems.push(`atribut tidak sah di <${name}${rest}>`);
    if (!selfClose) stack.push(name!);
  }
  if (stack.length) problems.push(`tag tidak ditutup: ${stack.join(", ")}`);
  return problems;
}

const svgs = loadQuestionFiles().flatMap(({ data }) =>
  data.questions.flatMap((q) => [
    ...(q.figureSvg ? [[`${q.slug} soal`, q.figureSvg] as const] : []),
    ...q.options.flatMap((o) => (o.figureSvg ? [[`${q.slug} opsi ${o.key}`, o.figureSvg] as const] : [])),
  ]),
);

describe("gambar SVG soal adalah XML yang sah", () => {
  it("ada gambar yang diperiksa", () => expect(svgs.length).toBeGreaterThan(0));
  it.each(svgs)("%s", (_, svg) => {
    expect(svg.startsWith("<svg ")).toBe(true);
    expect(xmlProblems(svg)).toEqual([]);
  });
});

describe("isian setengah", () => {
  it("setiap bentuk punya potongan sendiri, bukan satu potongan untuk seluruh sel", () => {
    let diperiksa = 0;
    for (const [nama, svg] of svgs) {
      for (const [, count, isi] of svg.matchAll(/<g data-cell="1"[^>]*data-count="(\d)" data-fill="setengah"[^>]*>(.*?)<\/g>/g)) {
        diperiksa++;
        expect(isi!.match(/<clipPath /g), nama).toHaveLength(Number(count));
      }
    }
    expect(diperiksa).toBeGreaterThan(0);
  });
});

describe("pemeriksa XML menolak contoh rusak", () => {
  it("atribut tanpa nilai", () => expect(xmlProblems('<svg a="1"><g data-cell></g></svg>')).not.toEqual([]));
  it("tag tidak ditutup", () => expect(xmlProblems('<svg a="1"><g></svg>')).not.toEqual([]));
  it("contoh sah", () => expect(xmlProblems('<svg a="1"><g b="2"><circle r="3"/></g></svg>')).toEqual([]));
});
