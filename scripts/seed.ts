import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { db } from "../src/db";
import {
  questionFileSchema,
  type QuestionFile,
} from "../src/lib/exam/question";
import { seedQuestions } from "../src/lib/exam/seed";

const CONTENT_DIR = path.resolve(process.cwd(), "content/questions");

async function loadFiles(): Promise<{ file: string; data: QuestionFile }[]> {
  let names: string[];
  try {
    names = (await readdir(CONTENT_DIR))
      .filter((n) => n.endsWith(".json"))
      .sort();
  } catch {
    console.error(`Folder ${CONTENT_DIR} tidak ada. Buat dulu berkas soal.`);
    process.exit(1);
  }

  const loaded: { file: string; data: QuestionFile }[] = [];
  for (const name of names) {
    const raw = await readFile(path.join(CONTENT_DIR, name), "utf8");
    const parsed = questionFileSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      console.error(
        `Berkas ${name} tidak valid: ${issue?.path.join(".") ?? ""} ${issue?.message ?? ""}`,
      );
      process.exit(1);
    }
    loaded.push({ file: name, data: parsed.data });
  }
  return loaded;
}

async function main() {
  const loaded = await loadFiles();
  const result = await seedQuestions(
    db,
    loaded.map((l) => l.data),
  );
  console.log(
    `${loaded.length} berkas, ${result.upserted} soal disimpan, ${result.archived} diarsipkan.`,
  );
  await db.$client.end();
}

void main();
