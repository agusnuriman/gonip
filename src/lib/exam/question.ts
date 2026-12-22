import { z } from "zod";
import { BLUEPRINT, SECTIONS } from "./rules";

export const OPTION_KEYS = ["A", "B", "C", "D", "E"] as const;
export type OptionKey = (typeof OPTION_KEYS)[number];

const optionSchema = z.strictObject({
  key: z.enum(OPTION_KEYS),
  text: z.string().min(1),
  figureSvg: z.string().optional(),
  points: z.int(),
});

export const questionSchema = z.strictObject({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  stem: z.string().min(1),
  figureSvg: z.string().optional(),
  options: z
    .array(optionSchema)
    .refine((options) => options.map((o) => o.key).join("") === "ABCDE", "Opsi harus A sampai E berurutan"),
  explanation: z.string().min(1),
  reference: z.string().optional(),
});

export const questionFileSchema = z
  .strictObject({
    section: z.enum(SECTIONS),
    topic: z.string(),
    status: z.enum(["draft", "published"]),
    questions: z.array(questionSchema),
  })
  .superRefine((file, ctx) => {
    if (!BLUEPRINT.some((b) => b.section === file.section && b.topic === file.topic)) {
      ctx.addIssue({ code: "custom", path: ["topic"], message: `Topik "${file.topic}" tidak ada di ${file.section}` });
    }
    const expected = file.section === "TKP" ? "1,2,3,4,5" : "0,0,0,0,5";
    file.questions.forEach((question, i) => {
      const points = question.options.map((o) => o.points).sort((a, b) => a - b);
      if (points.join() !== expected) {
        ctx.addIssue({
          code: "custom",
          path: ["questions", i, "options"],
          message: `Poin ${question.slug} harus terdiri dari ${expected}`,
        });
      }
    });
  });

export type Option = z.infer<typeof optionSchema>;
export type Question = z.infer<typeof questionSchema>;
export type QuestionFile = z.infer<typeof questionFileSchema>;
