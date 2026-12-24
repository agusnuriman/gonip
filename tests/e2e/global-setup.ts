import { sql } from "drizzle-orm";
import { db } from "@/db";
import { seedQuestions } from "@/lib/exam/seed";
import { fixtureFiles } from "../fixtures/questions";

/** Aplikasi E2E memakai database tes; soal berasal dari fixture yang sudah terbit. */
export default async function globalSetup() {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  await db.execute(
    sql`truncate "user", questions, attempts, attempt_items cascade`,
  );
  await seedQuestions(db, [...fixtureFiles(), ...fixtureFiles(2)]);
}
