import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { questionFileSchema, type QuestionFile } from "./question";

const CONTENT_DIR = path.resolve(process.cwd(), "content/questions");

/** Semua berkas soal di content/questions/paket-N/. Melempar bila ada berkas yang tidak valid. */
export function loadQuestionFiles(): { paket: string; file: string; data: QuestionFile }[] {
  const pakets = readdirSync(CONTENT_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  return pakets.flatMap((paket) =>
    readdirSync(path.join(CONTENT_DIR, paket))
      .filter((name) => name.endsWith(".json"))
      .sort()
      .map((file) => {
        const raw = readFileSync(path.join(CONTENT_DIR, paket, file), "utf8");
        const parsed = questionFileSchema.safeParse(JSON.parse(raw));
        if (!parsed.success) {
          const issues = parsed.error.issues.map((i) => `${i.path.join(".") || "(akar)"}: ${i.message}`).join("; ");
          throw new Error(`Berkas ${paket}/${file} tidak valid: ${issues}`);
        }
        return { paket, file, data: parsed.data };
      }),
  );
}
