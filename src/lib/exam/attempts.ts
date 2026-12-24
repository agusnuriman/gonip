import { and, eq, isNotNull, ne, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { attemptItems, attempts, questions, type Snapshot } from "@/db/schema";
import {
  BLUEPRINT,
  NotEnoughQuestionsError,
  durationMinutes,
  evaluate,
  isPackOpen,
  packCount,
  pickQuestions,
  scoreItems,
  type Formation,
  type Section,
} from "./rules";
import type { OptionKey } from "./question";

export type SaveInput = {
  selectedKey: OptionKey | null;
  flagged: boolean;
  revision: number;
};
export type ItemState = SaveInput & { position: number };

export type AttemptItemView = ItemState & {
  section: Section;
  topic: string;
  stem: string;
  figureSvg?: string;
  options: { key: OptionKey; text: string; figureSvg?: string }[];
};

export type AttemptView = {
  id: string;
  endsAt: string;
  serverNow: string;
  items: AttemptItemView[];
};

export type ResultItemView = {
  position: number;
  section: Section;
  topic: string;
  stem: string;
  figureSvg?: string;
  selectedKey: OptionKey | null;
  flagged: boolean;
  points: number;
  /** Hanya ada bila pemanggil meminta revealKey (superadmin). */
  correctKey?: OptionKey;
  options: {
    key: OptionKey;
    text: string;
    figureSvg?: string;
    points?: number;
  }[];
  explanation: string;
  reference?: string;
};

export type ResultView = {
  id: string;
  paket: number | null;
  status: "submitted" | "expired";
  formation: Formation;
  startedAt: string;
  submittedAt: string;
  total: number;
  passed: boolean;
  requirements: {
    label: string;
    score: number;
    minimum: number;
    met: boolean;
  }[];
  sections: { section: Section; score: number; maximum: number }[];
  topics: {
    section: Section;
    topic: string;
    percentage: number;
    total: number;
  }[];
  items: ResultItemView[];
};

const MAX_SCORE: Record<Section, number> = { TWK: 150, TIU: 175, TKP: 225 };

type AttemptRow = typeof attempts.$inferSelect;
type ItemRow = typeof attemptItems.$inferSelect;
/** Koneksi atau transaksi: keduanya bisa menjalankan query yang sama. */
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

function pointsOf(snapshot: Snapshot, selectedKey: OptionKey | null) {
  if (!selectedKey) return 0;
  return snapshot.options.find((o) => o.key === selectedKey)?.points ?? 0;
}

function correctKeyOf(snapshot: Snapshot): OptionKey {
  const best = snapshot.options.reduce((a, b) => (b.points > a.points ? b : a));
  return best.key;
}

/** Kunci baris attempt; mengembalikan null bila bukan milik pengguna ini. */
async function lockAttempt(tx: Tx, userId: string, id: string) {
  const rows = await tx
    .select()
    .from(attempts)
    .where(and(eq(attempts.id, id), eq(attempts.userId, userId)))
    .for("update");
  return rows[0] ?? null;
}

/** Tandai percobaan selesai bila waktunya habis. Mengembalikan baris terbaru. */
async function expireIfNeeded(
  tx: Tx,
  row: AttemptRow,
  now: Date,
): Promise<AttemptRow> {
  if (row.status !== "active" || !row.endsAt || now < row.endsAt) return row;
  const status = "expired" as const;
  const submittedAt = row.endsAt;
  await applyScores(tx, row, submittedAt, status);
  return { ...row, status, submittedAt };
}

async function applyScores(
  tx: Tx,
  row: AttemptRow,
  submittedAt: Date,
  status: "submitted" | "expired",
) {
  const items = await tx
    .select()
    .from(attemptItems)
    .where(eq(attemptItems.attemptId, row.id));
  const scored = items.map((item) => ({
    section: item.section,
    points: pointsOf(item.snapshot, item.selectedKey),
  }));
  const scores = scoreItems(scored);
  const { passed } = evaluate(row.formation, scores);

  await tx
    .update(attempts)
    .set({
      status,
      submittedAt,
      scoreTwk: scores.TWK,
      scoreTiu: scores.TIU,
      scoreTkp: scores.TKP,
      passed,
      updatedAt: new Date(),
    })
    .where(eq(attempts.id, row.id));

  for (const item of items) {
    await tx
      .update(attemptItems)
      .set({
        points: pointsOf(item.snapshot, item.selectedKey),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(attemptItems.attemptId, item.attemptId),
          eq(attemptItems.position, item.position),
        ),
      );
  }
}

/** Paket belum terbuka untuk pengguna ini, atau nomornya melebihi stok soal. */
export class PackLockedError extends Error {}

export async function startSimulation(
  db: Db,
  userId: string,
  formation: Formation,
  paket: number,
  now: Date,
) {
  const active = await findActive(db, userId, now);
  if (active) return { id: active.id, resumed: true };

  const pool = await db
    .select()
    .from(questions)
    .where(sql`${questions.status} = 'published'`);
  const history = await db
    .select({
      questionId: attemptItems.questionId,
      attemptId: attempts.id,
      paket: attempts.paket,
      startedAt: attempts.startedAt,
    })
    .from(attemptItems)
    .innerJoin(attempts, eq(attempts.id, attemptItems.attemptId))
    .where(eq(attempts.userId, userId))
    .orderBy(attempts.startedAt);

  const finished = new Set(history.flatMap((h) => h.paket ?? []));
  if (paket > Math.max(1, packCount(pool)) || !isPackOpen(paket, finished)) throw new PackLockedError();

  // Paket yang diulang memakai soal yang sama. Paket baru diisi soal yang belum pernah dilihat.
  const lastAttempt = history.findLast((h) => h.paket === paket)?.attemptId;
  const sameIds = new Set(history.filter((h) => h.attemptId === lastAttempt).map((h) => h.questionId));
  const samePack = pool.filter((q) => sameIds.has(q.id));
  const seenAt = new Map(history.flatMap((h) => (h.questionId ? [[h.questionId, h.startedAt.getTime()] as const] : [])));
  // Bila sebagian soal paket lama sudah ditarik, paket itu diisi ulang. Melempar NotEnoughQuestionsError bila stok kurang.
  const picked = packCount(samePack) >= 1 ? pickQuestions(samePack) : pickQuestions(pool, seenAt);

  try {
    const created = await db.transaction(async (tx) => {
      const endsAt = new Date(
        now.getTime() + durationMinutes(formation) * 60_000,
      );
      const [attempt] = await tx
        .insert(attempts)
        .values({
          userId,
          mode: "simulation",
          formation,
          paket,
          status: "active",
          startedAt: now,
          endsAt,
        })
        .returning();

      await tx.insert(attemptItems).values(
        picked.map((question, index) => ({
          attemptId: attempt.id,
          position: index + 1,
          questionId: question.id,
          section: question.section,
          topic: question.topic,
          snapshot: {
            stem: question.stem,
            figureSvg: question.figureSvg ?? undefined,
            options: question.options,
            explanation: question.explanation,
            reference: question.reference ?? undefined,
          } satisfies Snapshot,
        })),
      );
      return attempt;
    });
    return { id: created.id, resumed: false };
  } catch (error) {
    if (error instanceof NotEnoughQuestionsError) throw error;
    // Benturan indeks satu-simulasi-aktif: kembalikan simulasi yang sudah ada.
    const race = await findActive(db, userId, now);
    if (race) return { id: race.id, resumed: true };
    throw error;
  }
}

async function findActive(db: Db, userId: string, now: Date) {
  const rows = await db
    .select()
    .from(attempts)
    .where(
      and(
        eq(attempts.userId, userId),
        eq(attempts.mode, "simulation"),
        eq(attempts.status, "active"),
      ),
    );
  const row = rows[0];
  if (!row) return null;
  if (row.endsAt && now >= row.endsAt) {
    await db.transaction((tx) => expireIfNeeded(tx, row, now));
    return null;
  }
  return row;
}

export async function getAttempt(
  db: Db,
  userId: string,
  id: string,
  now: Date,
) {
  const row = await db
    .select()
    .from(attempts)
    .where(and(eq(attempts.id, id), eq(attempts.userId, userId)));
  if (!row[0]) return null;

  const current = await db.transaction((tx) => expireIfNeeded(tx, row[0], now));
  if (current.status !== "active" || !current.endsAt)
    return { status: "finished" as const };

  const items = await db
    .select()
    .from(attemptItems)
    .where(eq(attemptItems.attemptId, id))
    .orderBy(attemptItems.position);

  // Kolom dipilih satu per satu: poin, pembahasan, dan rujukan tidak pernah ikut terkirim.
  const view: AttemptView = {
    id,
    endsAt: current.endsAt.toISOString(),
    serverNow: now.toISOString(),
    items: items.map((item) => ({
      position: item.position,
      selectedKey: item.selectedKey,
      flagged: item.flagged,
      revision: item.revision,
      section: item.section,
      topic: item.topic,
      stem: item.snapshot.stem,
      ...(item.snapshot.figureSvg
        ? { figureSvg: item.snapshot.figureSvg }
        : {}),
      options: item.snapshot.options.map((option) => ({
        key: option.key,
        text: option.text,
        ...(option.figureSvg ? { figureSvg: option.figureSvg } : {}),
      })),
    })),
  };
  return { status: "active" as const, attempt: view };
}

export async function saveItem(
  db: Db,
  userId: string,
  id: string,
  position: number,
  input: SaveInput,
  now: Date,
) {
  return db.transaction(async (tx) => {
    const row = await lockAttempt(tx, userId, id);
    if (!row) return null;

    const current = await expireIfNeeded(tx, row, now);
    if (current.status !== "active") return { status: "finished" as const };

    const items = await tx
      .select()
      .from(attemptItems)
      .where(
        and(
          eq(attemptItems.attemptId, id),
          eq(attemptItems.position, position),
        ),
      );
    const item = items[0];
    if (!item) return null;

    const state = (row_: ItemRow): ItemState => ({
      position: row_.position,
      selectedKey: row_.selectedKey,
      flagged: row_.flagged,
      revision: row_.revision,
    });

    if (input.revision !== item.revision) {
      const same =
        input.selectedKey === item.selectedKey &&
        input.flagged === item.flagged;
      return {
        status: same ? ("saved" as const) : ("conflict" as const),
        item: state(item),
      };
    }

    const [updated] = await tx
      .update(attemptItems)
      .set({
        selectedKey: input.selectedKey,
        flagged: input.flagged,
        revision: item.revision + 1,
        points: pointsOf(item.snapshot, input.selectedKey),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(attemptItems.attemptId, id),
          eq(attemptItems.position, position),
        ),
      )
      .returning();

    return { status: "saved" as const, item: state(updated) };
  });
}

export async function submitAttempt(
  db: Db,
  userId: string,
  id: string,
  now: Date,
) {
  return db.transaction(async (tx) => {
    const row = await lockAttempt(tx, userId, id);
    if (!row) return null;
    if (row.status !== "active") return "finished" as const;

    const submittedAt = row.endsAt && now >= row.endsAt ? row.endsAt : now;
    const status =
      row.endsAt && now >= row.endsAt
        ? ("expired" as const)
        : ("submitted" as const);
    await applyScores(tx, row, submittedAt, status);
    return "finished" as const;
  });
}

export async function getResult(
  db: Db,
  userId: string,
  id: string,
  now: Date,
  { revealKey = false }: { revealKey?: boolean } = {},
): Promise<ResultView | null> {
  const rows = await db
    .select()
    .from(attempts)
    .where(and(eq(attempts.id, id), eq(attempts.userId, userId)));
  const row = rows[0];
  if (!row) return null;

  const current = await db.transaction((tx) => expireIfNeeded(tx, row, now));
  if (current.status === "active") return null;

  const items = await db
    .select()
    .from(attemptItems)
    .where(eq(attemptItems.attemptId, id))
    .orderBy(attemptItems.position);

  const scores = scoreItems(
    items.map((item) => ({
      section: item.section,
      points: pointsOf(item.snapshot, item.selectedKey),
    })),
  );
  const verdict = evaluate(current.formation, scores);

  const topics = BLUEPRINT.map(({ section, topic }) => {
    const topicItems = items.filter(
      (i) => i.section === section && i.topic === topic,
    );
    const earned = topicItems.reduce(
      (sum, i) => sum + pointsOf(i.snapshot, i.selectedKey),
      0,
    );
    const maximum = topicItems.reduce(
      (sum, i) => sum + Math.max(...i.snapshot.options.map((o) => o.points)),
      0,
    );
    return {
      section,
      topic,
      percentage: maximum === 0 ? 0 : Math.round((earned / maximum) * 100),
      total: topicItems.length,
    };
  }).sort((a, b) => a.percentage - b.percentage);

  return {
    id,
    paket: current.paket,
    status: current.status === "expired" ? "expired" : "submitted",
    formation: current.formation,
    startedAt: current.startedAt.toISOString(),
    submittedAt: (current.submittedAt ?? now).toISOString(),
    total: verdict.total,
    passed: verdict.passed,
    requirements: verdict.requirements,
    sections: (["TWK", "TIU", "TKP"] as Section[]).map((section) => ({
      section,
      score: scores[section],
      maximum: MAX_SCORE[section],
    })),
    topics,
    items: items.map((item) => ({
      position: item.position,
      section: item.section,
      topic: item.topic,
      stem: item.snapshot.stem,
      ...(item.snapshot.figureSvg
        ? { figureSvg: item.snapshot.figureSvg }
        : {}),
      selectedKey: item.selectedKey,
      flagged: item.flagged,
      points: pointsOf(item.snapshot, item.selectedKey),
      ...(revealKey ? { correctKey: correctKeyOf(item.snapshot) } : {}),
      options: revealKey
        ? item.snapshot.options
        : item.snapshot.options.map(({ points: _points, ...rest }) => rest),
      explanation: item.snapshot.explanation,
      ...(item.snapshot.reference
        ? { reference: item.snapshot.reference }
        : {}),
    })),
  };
}

export async function getHomeState(db: Db, userId: string, now: Date) {
  const active = await findActive(db, userId, now);
  const finished = await db
    .select({ id: attempts.id })
    .from(attempts)
    .where(and(eq(attempts.userId, userId), ne(attempts.status, "active")))
    .orderBy(sql`${attempts.submittedAt} desc`);
  return {
    activeId: active?.id ?? null,
    lastFinishedId: finished[0]?.id ?? null,
    finishedCount: finished.length,
  };
}

export type PackView = { paket: number; open: boolean; lastScore: number | null };

/** Daftar paket untuk halaman mulai, dengan skor terakhir bagi paket yang sudah selesai. */
export async function getPacks(db: Db, userId: string): Promise<PackView[]> {
  const stock = await db
    .select({ section: questions.section, topic: questions.topic })
    .from(questions)
    .where(eq(questions.status, "published"));
  const done = await db
    .select({ paket: attempts.paket, twk: attempts.scoreTwk, tiu: attempts.scoreTiu, tkp: attempts.scoreTkp })
    .from(attempts)
    .where(and(eq(attempts.userId, userId), ne(attempts.status, "active"), isNotNull(attempts.paket)))
    .orderBy(attempts.startedAt);
  const lastScore = new Map(done.map((d) => [d.paket!, (d.twk ?? 0) + (d.tiu ?? 0) + (d.tkp ?? 0)]));
  const finished = new Set(lastScore.keys());
  return Array.from({ length: packCount(stock) }, (_, i) => ({
    paket: i + 1,
    open: isPackOpen(i + 1, finished),
    lastScore: lastScore.get(i + 1) ?? null,
  }));
}

/** Hapus semua simulasi selesai milik pengguna (itemnya ikut lewat cascade). Yang masih berjalan disisakan. */
export async function resetHistory(db: Db, userId: string, now: Date): Promise<number> {
  await findActive(db, userId, now); // simulasi yang waktunya habis ditutup dulu, jadi terhitung selesai
  const deleted = await db
    .delete(attempts)
    .where(and(eq(attempts.userId, userId), ne(attempts.status, "active")))
    .returning({ id: attempts.id });
  return deleted.length;
}
