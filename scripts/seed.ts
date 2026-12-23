import { db } from "../src/db";
import { loadQuestionFiles } from "../src/lib/exam/content";
import { seedQuestions } from "../src/lib/exam/seed";

async function main() {
  const files = loadQuestionFiles();
  const result = await seedQuestions(
    db,
    files.map((f) => f.data),
  );
  console.log(`${files.length} berkas, ${result.upserted} soal disimpan, ${result.archived} diarsipkan.`);
  await db.$client.end();
}

void main();
