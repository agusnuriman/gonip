import { and, ne, notInArray, sql } from "drizzle-orm";
import { questions } from "@/db/schema";
import type { Db } from "@/db";
import { questionFileSchema, type QuestionFile } from "./question";

export type SeedResult = { upserted: number; archived: number };

/**
 * Impor soal dari berkas konten dalam satu transaksi.
 * Slug yang tidak lagi ada di berkas diarsipkan, bukan dihapus, supaya hasil lama tetap utuh.
 */
export async function seedQuestions(
  db: Db,
  files: QuestionFile[],
): Promise<SeedResult> {
  const rows: {
    slug: string;
    section: QuestionFile["section"];
    topic: string;
    stem: string;
    figureSvg: string | null;
    options: QuestionFile["questions"][number]["options"];
    explanation: string;
    reference: string | null;
    status: "draft" | "published";
    source: string;
  }[] = [];

  files.forEach((file, index) => {
    const name = fileLabel(file, index);
    const parsed = questionFileSchema.safeParse(file);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new Error(
        `Berkas ${name} tidak valid: ${issue?.path.join(".") ?? ""} ${issue?.message ?? ""}`.trim(),
      );
    }
    for (const question of parsed.data.questions) {
      if (rows.some((r) => r.slug === question.slug)) {
        throw new Error(`Slug ganda "${question.slug}" pada berkas ${name}`);
      }
      rows.push({
        slug: question.slug,
        section: parsed.data.section,
        topic: parsed.data.topic,
        stem: question.stem,
        figureSvg: question.figureSvg ?? null,
        options: question.options,
        explanation: question.explanation,
        reference: question.reference ?? null,
        status: parsed.data.status,
        source: name,
      });
    }
  });

  return db.transaction(async (tx) => {
    const upserted = await tx
      .insert(questions)
      .values(
        rows.map((r) => ({
          slug: r.slug,
          section: r.section,
          topic: r.topic,
          stem: r.stem,
          figureSvg: r.figureSvg,
          options: r.options,
          explanation: r.explanation,
          reference: r.reference,
          status: r.status,
        })),
      )
      .onConflictDoUpdate({
        target: questions.slug,
        set: {
          section: sql`excluded.section`,
          topic: sql`excluded.topic`,
          stem: sql`excluded.stem`,
          figureSvg: sql`excluded.figure_svg`,
          options: sql`excluded.options`,
          explanation: sql`excluded.explanation`,
          reference: sql`excluded.reference`,
          status: sql`excluded.status`,
          updatedAt: new Date(),
        },
      })
      .returning({ id: questions.id });

    const slugs = rows.map((r) => r.slug);
    const archived = await tx
      .update(questions)
      .set({ status: "archived", updatedAt: new Date() })
      .where(
        slugs.length === 0
          ? ne(questions.status, "archived")
          : and(
              ne(questions.status, "archived"),
              notInArray(questions.slug, slugs),
            ),
      )
      .returning({ slug: questions.slug });

    return { upserted: upserted.length, archived: archived.length };
  });
}

function fileLabel(file: QuestionFile, index: number) {
  return (
    `${file.section}-${file.topic}`.toLowerCase().replace(/[^a-z0-9]+/g, "-") +
    `#${index}`
  );
}
