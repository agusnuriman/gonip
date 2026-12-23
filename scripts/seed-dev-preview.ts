import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { db } from "../src/db";
import {
  questionFileSchema,
  type QuestionFile,
} from "../src/lib/exam/question";
import { seedQuestions } from "../src/lib/exam/seed";

const CONTENT_DIR = path.resolve(process.cwd(), "content/questions");

/**
 * Alat dev untuk inspeksi: men-seed soal asli dari
 * content/questions ke database dev dengan status "published" di memori,
 * supaya simulasi bisa dijalankan untuk peninjauan bersama. Berkas draf yang
 * di-commit TIDAK diubah — menerbitkan draf tetap keputusan pemilik di Step 8.
 */
async function main() {
  const names = (await readdir(CONTENT_DIR))
    .filter((n) => n.endsWith(".json"))
    .sort();
  const files: QuestionFile[] = [];
  for (const name of names) {
    const raw = await readFile(path.join(CONTENT_DIR, name), "utf8");
    const parsed = questionFileSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      console.error(`Berkas ${name} tidak valid.`);
      process.exit(1);
    }
    files.push({ ...parsed.data, status: "published" });
  }
  const result = await seedQuestions(db, files);
  console.log(
    `[inspeksi] ${files.length} berkas diterbitkan ke dev, ${result.upserted} soal disimpan, ${result.archived} diarsipkan.`,
  );
  await db.$client.end();
}

void main();
