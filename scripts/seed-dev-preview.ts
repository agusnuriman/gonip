import { db } from "../src/db";
import { loadQuestionFiles } from "../src/lib/exam/content";
import { seedQuestions } from "../src/lib/exam/seed";

/**
 * Alat dev untuk peninjauan: mengisi database dev dengan semua soal berstatus
 * "published" di memori, termasuk yang masih draf. Berkas soal TIDAK diubah;
 * menerbitkan draf tetap keputusan pemilik.
 */
async function main() {
  const files = loadQuestionFiles();
  const result = await seedQuestions(
    db,
    files.map((f) => ({ ...f.data, status: "published" as const })),
  );
  console.log(
    `[inspeksi] ${files.length} berkas diterbitkan ke dev, ${result.upserted} soal disimpan, ${result.archived} diarsipkan.`,
  );
  await db.$client.end();
}

void main();
