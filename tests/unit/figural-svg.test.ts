import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { QuestionFile } from "@/lib/exam/question";

const DIR = path.resolve(process.cwd(), "content/questions");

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

const svgs = readdirSync(DIR)
  .filter((n) => n.endsWith(".json"))
  .flatMap((n) => {
    const file = JSON.parse(readFileSync(path.join(DIR, n), "utf8")) as QuestionFile;
    return file.questions.flatMap((q) => [
      ...(q.figureSvg ? [[`${q.slug} soal`, q.figureSvg] as const] : []),
      ...q.options.flatMap((o) => (o.figureSvg ? [[`${q.slug} opsi ${o.key}`, o.figureSvg] as const] : [])),
    ]);
  });

describe("gambar SVG soal adalah XML yang sah", () => {
  it("ada gambar yang diperiksa", () => expect(svgs.length).toBeGreaterThan(0));
  it.each(svgs)("%s", (_, svg) => {
    expect(svg.startsWith("<svg ")).toBe(true);
    expect(xmlProblems(svg)).toEqual([]);
  });
});

describe("pemeriksa XML menolak contoh rusak", () => {
  it("atribut tanpa nilai", () => expect(xmlProblems('<svg a="1"><g data-cell></g></svg>')).not.toEqual([]));
  it("tag tidak ditutup", () => expect(xmlProblems('<svg a="1"><g></svg>')).not.toEqual([]));
  it("contoh sah", () => expect(xmlProblems('<svg a="1"><g b="2"><circle r="3"/></g></svg>')).toEqual([]));
});
