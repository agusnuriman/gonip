import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/db";
import { attempts, questions } from "@/db/schema";
import {
  getAttempt,
  getResult,
  getHomeState,
  saveItem,
  startSimulation,
  submitAttempt,
} from "@/lib/exam/attempts";
import { seedQuestions } from "@/lib/exam/seed";
import { fixtureFiles } from "../fixtures/questions";
import { createUser, resetDb } from "../helpers/db";

const T0 = new Date("2026-12-22T00:00:00Z");
const inMinutes = (m: number) => new Date(T0.getTime() + m * 60_000);

beforeEach(async () => {
  await resetDb();
  await seedQuestions(db, fixtureFiles());
});

describe("startSimulation", () => {
  it("membuat 110 item dengan batas waktu 100 menit, 130 untuk netra", async () => {
    const userId = await createUser("u-1");
    const { id, resumed } = await startSimulation(db, userId, "umum", T0);
    expect(resumed).toBe(false);

    const items = await db
      .select()
      .from(sql`attempt_items`)
      .where(sql`attempt_id = ${id}`);
    expect(items.length).toBe(110);

    const [row] = await db
      .select()
      .from(attempts)
      .where(sql`${attempts.id} = ${id}`);
    expect(row!.endsAt!.getTime() - T0.getTime()).toBe(100 * 60_000);

    const netra = await createUser("u-2");
    const second = await startSimulation(db, netra, "disabilitas_netra", T0);
    const [netraRow] = await db
      .select()
      .from(attempts)
      .where(sql`${attempts.id} = ${second.id}`);
    expect(netraRow!.endsAt!.getTime() - T0.getTime()).toBe(130 * 60_000);
  });

  it("dua panggilan bersamaan mengembalikan id yang sama", async () => {
    const userId = await createUser("u-3");
    const [a, b] = await Promise.all([
      startSimulation(db, userId, "umum", T0),
      startSimulation(db, userId, "umum", T0),
    ]);
    expect(a.id).toBe(b.id);
    const count = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(attempts);
    expect(count[0].n).toBe(1);
  });
});

describe("getAttempt", () => {
  it("tidak membocorkan kunci, pembahasan, atau rujukan", async () => {
    const userId = await createUser("u-4");
    const { id } = await startSimulation(db, userId, "umum", T0);
    const result = await getAttempt(db, userId, id, T0);
    expect(result?.status).toBe("active");
    const json = JSON.stringify(result);
    expect(json).not.toContain("points");
    expect(json).not.toContain("explanation");
    expect(json).not.toContain("reference");
  });

  it("percobaan pengguna lain dijawab null", async () => {
    const owner = await createUser("u-5");
    const other = await createUser("u-6");
    const { id } = await startSimulation(db, owner, "umum", T0);
    expect(await getAttempt(db, other, id, T0)).toBeNull();
    expect(
      await saveItem(
        db,
        other,
        id,
        1,
        { selectedKey: "A", flagged: false, revision: 0 },
        T0,
      ),
    ).toBeNull();
    expect(await submitAttempt(db, other, id, T0)).toBeNull();
    expect(await getResult(db, other, id, T0)).toBeNull();
  });

  it("waktu habis membuat status finished dengan submitted_at sama dengan ends_at", async () => {
    const userId = await createUser("u-7");
    const { id } = await startSimulation(db, userId, "umum", T0);
    expect(await getAttempt(db, userId, id, inMinutes(100))).toEqual({
      status: "finished",
    });
    expect(
      await saveItem(
        db,
        userId,
        id,
        1,
        { selectedKey: "A", flagged: false, revision: 0 },
        inMinutes(101),
      ),
    ).toEqual({
      status: "finished",
    });

    const result = await getResult(db, userId, id, inMinutes(101));
    expect(result?.status).toBe("expired");
    const [row] = await db
      .select()
      .from(attempts)
      .where(sql`${attempts.id} = ${id}`);
    expect(row!.submittedAt?.getTime()).toBe(row!.endsAt?.getTime());
  });
});

describe("saveItem", () => {
  it("revision lama dengan jawaban berbeda menghasilkan conflict", async () => {
    const userId = await createUser("u-8");
    const { id } = await startSimulation(db, userId, "umum", T0);

    const first = await saveItem(
      db,
      userId,
      id,
      1,
      { selectedKey: "A", flagged: false, revision: 0 },
      T0,
    );
    expect(first?.status).toBe("saved");
    expect((first as { item: { revision: number } }).item.revision).toBe(1);

    const stale = await saveItem(
      db,
      userId,
      id,
      1,
      { selectedKey: "B", flagged: false, revision: 0 },
      T0,
    );
    expect(stale?.status).toBe("conflict");

    const replay = await saveItem(
      db,
      userId,
      id,
      1,
      { selectedKey: "A", flagged: false, revision: 0 },
      T0,
    );
    expect(replay?.status).toBe("saved");
  });

  it("posisi di luar 1..110 ditolak", async () => {
    const userId = await createUser("u-9");
    const { id } = await startSimulation(db, userId, "umum", T0);
    expect(
      await saveItem(
        db,
        userId,
        id,
        0,
        { selectedKey: "A", flagged: false, revision: 0 },
        T0,
      ),
    ).toBeNull();
    expect(
      await saveItem(
        db,
        userId,
        id,
        111,
        { selectedKey: "A", flagged: false, revision: 0 },
        T0,
      ),
    ).toBeNull();
  });
});

describe("kunci jawaban di hasil", () => {
  it("disembunyikan secara bawaan dan hanya terkirim bila revealKey", async () => {
    const userId = await createUser("u-key");
    const { id } = await startSimulation(db, userId, "umum", T0);
    await submitAttempt(db, userId, id, T0);

    const hidden = await getResult(db, userId, id, T0);
    expect(hidden).not.toBeNull();
    for (const item of hidden!.items) {
      expect(item.correctKey).toBeUndefined();
      for (const option of item.options) expect(option.points).toBeUndefined();
      expect(item.explanation.length).toBeGreaterThan(0);
    }
    expect(JSON.stringify(hidden)).not.toContain("correctKey");

    const shown = await getResult(db, userId, id, T0, { revealKey: true });
    for (const item of shown!.items) {
      expect(item.correctKey).toMatch(/^[A-E]$/);
      for (const option of item.options) expect(typeof option.points).toBe("number");
    }
  });
});

describe("submitAttempt dan getResult", () => {
  it("dua submit bersamaan menghasilkan satu nilai yang sama", async () => {
    const userId = await createUser("u-10");
    const { id } = await startSimulation(db, userId, "umum", T0);
    const [a, b] = await Promise.all([
      submitAttempt(db, userId, id, T0),
      submitAttempt(db, userId, id, T0),
    ]);
    expect(a).toBe("finished");
    expect(b).toBe("finished");
    const count = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(attempts);
    expect(count[0].n).toBe(1);
  });

  it("jawaban terbaik 150/175/225, semua kosong 0/0/0", async () => {
    const best = await createUser("u-11");
    const bestId = (await startSimulation(db, best, "umum", T0)).id;
    for (let position = 1; position <= 110; position++) {
      const view = await getAttempt(db, best, bestId, T0);
      if (view?.status !== "active") throw new Error("attempt hilang");
      const item = view.attempt.items[position - 1];
      const answer = await db
        .select({ snapshot: sql`snapshot` })
        .from(sql`attempt_items`)
        .where(sql`attempt_id = ${bestId} and position = ${position}`);
      const options = (
        answer[0].snapshot as { options: { key: string; points: number }[] }
      ).options;
      const correct = options.reduce((a, b) =>
        b.points > a.points ? b : a,
      ).key;
      void item;
      await saveItem(
        db,
        best,
        bestId,
        position,
        {
          selectedKey: correct as "A",
          flagged: false,
          revision: position - 1 >= 0 ? 0 : 0,
        },
        T0,
      );
    }
    await submitAttempt(db, best, bestId, T0);
    const bestResult = await getResult(db, best, bestId, T0);
    expect(bestResult?.sections).toEqual([
      { section: "TWK", score: 150, maximum: 150 },
      { section: "TIU", score: 175, maximum: 175 },
      { section: "TKP", score: 225, maximum: 225 },
    ]);
    expect(bestResult?.total).toBe(550);

    const empty = await createUser("u-12");
    const emptyId = (await startSimulation(db, empty, "umum", T0)).id;
    await submitAttempt(db, empty, emptyId, T0);
    const emptyResult = await getResult(db, empty, emptyId, T0);
    expect(emptyResult?.sections.map((s) => s.score)).toEqual([0, 0, 0]);
    expect(emptyResult?.passed).toBe(false);
  });

  it("mengubah soal tidak mengubah hasil lama", async () => {
    const userId = await createUser("u-13");
    const { id } = await startSimulation(db, userId, "umum", T0);
    await submitAttempt(db, userId, id, T0);
    const before = await getResult(db, userId, id, T0);

    await db
      .update(questions)
      .set({ stem: "STEM BERUBAH", explanation: "PENJELASAN BARU" });

    const after = await getResult(db, userId, id, T0);
    expect(after?.items[0].stem).toBe(before?.items[0].stem);
    expect(after?.items[0].explanation).toBe(before?.items[0].explanation);
  });
});

describe("getHomeState", () => {
  it("melaporkan simulasi aktif dan hasil terakhir", async () => {
    const userId = await createUser("u-14");
    expect(await getHomeState(db, userId, T0)).toEqual({
      activeId: null,
      lastFinishedId: null,
    });

    const { id } = await startSimulation(db, userId, "umum", T0);
    expect((await getHomeState(db, userId, T0)).activeId).toBe(id);

    await submitAttempt(db, userId, id, T0);
    const state = await getHomeState(db, userId, T0);
    expect(state.activeId).toBeNull();
    expect(state.lastFinishedId).toBe(id);
  });
});
