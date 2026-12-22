import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/db";
import { questions } from "@/db/schema";
import { seedQuestions } from "@/lib/exam/seed";
import { FIXTURE_TOTAL, fixtureFiles } from "../fixtures/questions";

async function countByStatus(status: string) {
  const rows = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(questions)
    .where(sql`${questions.status} = ${status}`);
  return rows[0].n;
}

beforeEach(async () => {
  await db.execute(sql`truncate questions cascade`);
});

describe("seedQuestions", () => {
  it("memasukkan 110 soal dan idempoten saat dijalankan dua kali", async () => {
    const first = await seedQuestions(db, fixtureFiles());
    expect(first.upserted).toBe(FIXTURE_TOTAL);
    expect(first.archived).toBe(0);

    const second = await seedQuestions(db, fixtureFiles());
    expect(second.upserted).toBe(FIXTURE_TOTAL);

    const total = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(questions);
    expect(total[0].n).toBe(FIXTURE_TOTAL);
    expect(await countByStatus("published")).toBe(FIXTURE_TOTAL);
  });

  it("mengarsipkan slug yang hilang dari berkas", async () => {
    await seedQuestions(db, fixtureFiles());

    const files = fixtureFiles();
    const removed = files[0].questions.pop()!;
    const result = await seedQuestions(db, files);

    expect(result.archived).toBe(1);
    const row = await db
      .select()
      .from(questions)
      .where(sql`${questions.slug} = ${removed.slug}`);
    expect(row[0].status).toBe("archived");
    expect(await countByStatus("published")).toBe(FIXTURE_TOTAL - 1);
  });

  it("membatalkan seluruh impor bila satu soal tidak valid", async () => {
    const files = fixtureFiles();
    files[1].questions[0].stem = "";

    await expect(seedQuestions(db, files)).rejects.toThrow(
      /stem|invalid|tidak/i,
    );

    const total = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(questions);
    expect(total[0].n).toBe(0);
  });

  it("menolak slug ganda dan menyebut nama berkas serta slugnya", async () => {
    const files = fixtureFiles();
    const duplicate = files[0].questions[0].slug;
    files[1].questions[0].slug = duplicate;

    await expect(seedQuestions(db, files)).rejects.toThrow(
      new RegExp(duplicate),
    );

    const total = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(questions);
    expect(total[0].n).toBe(0);
  });

  it("status draft pada berkas ikut tersimpan", async () => {
    const files = fixtureFiles().map((f) => ({
      ...f,
      status: "draft" as const,
    }));
    await seedQuestions(db, files);
    expect(await countByStatus("draft")).toBe(FIXTURE_TOTAL);
    expect(await countByStatus("published")).toBe(0);
  });
});
