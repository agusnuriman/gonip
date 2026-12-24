import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { OPTION_KEYS, type Option, type Question } from "../lib/exam/question";
import { FORMATIONS, SECTIONS } from "../lib/exam/rules";
import { user } from "./auth-schema";

const oneOf = (column: string, values: readonly string[]) =>
  sql.raw(`"${column}" in (${values.map((v) => `'${v}'`).join(", ")})`);
const time = (name: string) => timestamp(name, { withTimezone: true });
const updatedAt = () =>
  time("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const questions = pgTable(
  "questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    section: text("section", { enum: SECTIONS }).notNull(),
    topic: text("topic").notNull(),
    stem: text("stem").notNull(),
    figureSvg: text("figure_svg"),
    options: jsonb("options").$type<Option[]>().notNull(),
    explanation: text("explanation").notNull(),
    reference: text("reference"),
    status: text("status", { enum: ["draft", "published", "archived"] }).notNull().default("draft"),
    createdAt: time("created_at").notNull().defaultNow(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("questions_pool").on(t.status, t.section, t.topic),
    check("questions_section", oneOf("section", SECTIONS)),
    check("questions_status", oneOf("status", ["draft", "published", "archived"])),
    check("questions_five_options", sql`jsonb_typeof(${t.options}) = 'array' and jsonb_array_length(${t.options}) = 5`),
  ],
);

export const attempts = pgTable(
  "attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    mode: text("mode", { enum: ["simulation", "practice", "retry"] }).notNull(),
    formation: text("formation", { enum: FORMATIONS }).notNull(),
    /** Nomor paket di akun ini, mulai dari 1. Isinya diacak per pengguna, bukan nama folder soal. */
    paket: integer("paket"),
    status: text("status", { enum: ["active", "submitted", "expired"] }).notNull().default("active"),
    startedAt: time("started_at").notNull().defaultNow(),
    endsAt: time("ends_at"),
    submittedAt: time("submitted_at"),
    scoreTwk: integer("score_twk"),
    scoreTiu: integer("score_tiu"),
    scoreTkp: integer("score_tkp"),
    passed: boolean("passed"),
    createdAt: time("created_at").notNull().defaultNow(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("attempts_by_user").on(t.userId, t.startedAt.desc()),
    uniqueIndex("one_active_simulation")
      .on(t.userId)
      .where(sql`${t.mode} = 'simulation' and ${t.status} = 'active'`),
    check("attempts_mode", oneOf("mode", ["simulation", "practice", "retry"])),
    check("attempts_formation", oneOf("formation", FORMATIONS)),
    check("attempts_status", oneOf("status", ["active", "submitted", "expired"])),
    check("simulation_has_deadline", sql`(${t.mode} = 'simulation') = (${t.endsAt} is not null)`),
    check("finished_has_time", sql`(${t.status} = 'active') = (${t.submittedAt} is null)`),
  ],
);

/** Salinan soal saat ujian dimulai, supaya hasil lama tidak berubah ketika soal diedit. */
export type Snapshot = Pick<Question, "stem" | "figureSvg" | "options" | "explanation" | "reference">;

export const attemptItems = pgTable(
  "attempt_items",
  {
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => attempts.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    questionId: uuid("question_id").references(() => questions.id, { onDelete: "set null" }),
    section: text("section", { enum: SECTIONS }).notNull(),
    topic: text("topic").notNull(),
    snapshot: jsonb("snapshot").$type<Snapshot>().notNull(),
    selectedKey: text("selected_key", { enum: OPTION_KEYS }),
    flagged: boolean("flagged").notNull().default(false),
    points: integer("points"),
    revision: integer("revision").notNull().default(0),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.attemptId, t.position] }),
    index("attempt_items_question").on(t.questionId),
    index("attempt_items_topic").on(t.attemptId, t.topic),
    check("attempt_items_position", sql`${t.position} > 0`),
    check("attempt_items_section", oneOf("section", SECTIONS)),
    check("attempt_items_key", oneOf("selected_key", OPTION_KEYS)),
    check("attempt_items_points", sql`${t.points} between 0 and 5`),
  ],
);
