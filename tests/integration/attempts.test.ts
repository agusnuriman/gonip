import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/db";
import { attemptItems, attempts, questions } from "@/db/schema";
import {
  getAttempt,
  getResult,
  getHomeState,
  getPacks,
  PackLockedError,
  resetHistory,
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
    const { id, resumed } = await startSimulation(db, userId, "umum", 1, T0);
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
    const second = await startSimulation(db, netra, "disabilitas_netra", 1, T0);
    const [netraRow] = await db
      .select()
      .from(attempts)
      .where(sql`${attempts.id} = ${second.id}`);
    expect(netraRow!.endsAt!.getTime() - T0.getTime()).toBe(130 * 60_000);
  });

  it("dua panggilan bersamaan mengembalikan id yang sama", async () => {
    const userId = await createUser("u-3");
    const [a, b] = await Promise.all([
      startSimulation(db, userId, "umum", 1, T0),
      startSimulation(db, userId, "umum", 1, T0),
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
    const { id } = await startSimulation(db, userId, "umum", 1, T0);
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
    const { id } = await startSimulation(db, owner, "umum", 1, T0);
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
    const { id } = await startSimulation(db, userId, "umum", 1, T0);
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
    const { id } = await startSimulation(db, userId, "umum", 1, T0);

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
    const { id } = await startSimulation(db, userId, "umum", 1, T0);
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
    const { id } = await startSimulation(db, userId, "umum", 1, T0);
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
    const { id } = await startSimulation(db, userId, "umum", 1, T0);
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
    const bestId = (await startSimulation(db, best, "umum", 1, T0)).id;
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
    const emptyId = (await startSimulation(db, empty, "umum", 1, T0)).id;
    await submitAttempt(db, empty, emptyId, T0);
    const emptyResult = await getResult(db, empty, emptyId, T0);
    expect(emptyResult?.sections.map((s) => s.score)).toEqual([0, 0, 0]);
    expect(emptyResult?.passed).toBe(false);
  });

  it("mengubah soal tidak mengubah hasil lama", async () => {
    const userId = await createUser("u-13");
    const { id } = await startSimulation(db, userId, "umum", 1, T0);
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
      finishedCount: 0,
    });

    const { id } = await startSimulation(db, userId, "umum", 1, T0);
    expect((await getHomeState(db, userId, T0)).activeId).toBe(id);

    await submitAttempt(db, userId, id, T0);
    const state = await getHomeState(db, userId, T0);
    expect(state.activeId).toBeNull();
    expect(state.lastFinishedId).toBe(id);
  });
});

describe("variasi soal antar simulasi", () => {
  it("simulasi kedua memakai soal yang belum pernah dilihat pengguna itu", async () => {
    await seedQuestions(db, [...fixtureFiles(), ...fixtureFiles(2)]);
    const userId = await createUser("u-variasi");
    const soalDari = async (id: string) =>
      (await db.select({ q: attemptItems.questionId }).from(attemptItems).where(sql`attempt_id = ${id}`)).map((r) => r.q);

    const satu = await startSimulation(db, userId, "umum", 1, T0);
    await submitAttempt(db, userId, satu.id, T0);
    const dua = await startSimulation(db, userId, "umum", 2, inMinutes(5));

    const lama = new Set(await soalDari(satu.id));
    const baru = await soalDari(dua.id);
    expect(baru).toHaveLength(110);
    expect(baru.filter((q) => lama.has(q))).toEqual([]);
  });
});

describe("resetHistory", () => {
  it("menghapus simulasi selesai beserta itemnya, menyisakan yang masih berjalan", async () => {
    const userId = await createUser("u-reset");
    const selesai = await startSimulation(db, userId, "umum", 1, T0);
    await submitAttempt(db, userId, selesai.id, T0);
    const berjalan = await startSimulation(db, userId, "umum", 1, inMinutes(1));

    expect((await getHomeState(db, userId, inMinutes(2))).finishedCount).toBe(1);
    expect(await resetHistory(db, userId, inMinutes(2))).toBe(1);

    const state = await getHomeState(db, userId, inMinutes(2));
    expect(state).toEqual({ activeId: berjalan.id, lastFinishedId: null, finishedCount: 0 });
    const sisa = await db.select({ id: attemptItems.attemptId }).from(attemptItems);
    expect(new Set(sisa.map((r) => r.id))).toEqual(new Set([berjalan.id]));
  });

  it("tidak menyentuh riwayat pengguna lain", async () => {
    const saya = await createUser("u-reset-a");
    const lain = await createUser("u-reset-b");
    for (const u of [saya, lain]) {
      const { id } = await startSimulation(db, u, "umum", 1, T0);
      await submitAttempt(db, u, id, T0);
    }
    expect(await resetHistory(db, saya, T0)).toBe(1);
    expect((await getHomeState(db, lain, T0)).finishedCount).toBe(1);
  });

  it("simulasi yang waktunya sudah habis dihitung selesai dan ikut terhapus", async () => {
    const userId = await createUser("u-reset-habis");
    await startSimulation(db, userId, "umum", 1, T0);
    expect(await resetHistory(db, userId, inMinutes(101))).toBe(1);
    expect(await db.select().from(attempts)).toHaveLength(0);
  });
});

describe("paket berurutan", () => {
  const soalDari = async (id: string) =>
    new Set((await db.select({ q: attemptItems.questionId }).from(attemptItems).where(sql`attempt_id = ${id}`)).map((r) => r.q));
  const kerjakan = async (userId: string, paket: number, menit: number) => {
    const { id } = await startSimulation(db, userId, "umum", paket, inMinutes(menit));
    await submitAttempt(db, userId, id, inMinutes(menit));
    return id;
  };

  beforeEach(async () => {
    await seedQuestions(db, [...fixtureFiles(), ...fixtureFiles(2), ...fixtureFiles(3)]);
  });

  it("menolak paket yang terkunci atau tidak ada, dan membukanya setelah paket sebelumnya selesai", async () => {
    const userId = await createUser("u-paket");
    await expect(startSimulation(db, userId, "umum", 2, T0)).rejects.toBeInstanceOf(PackLockedError);
    await kerjakan(userId, 1, 0);
    await expect(startSimulation(db, userId, "umum", 3, T0)).rejects.toBeInstanceOf(PackLockedError);
    await kerjakan(userId, 2, 1);
    await kerjakan(userId, 3, 2);
    await expect(startSimulation(db, userId, "umum", 4, T0)).rejects.toBeInstanceOf(PackLockedError);
  });

  it("simulasi yang masih berjalan belum membuka paket berikutnya", async () => {
    const userId = await createUser("u-paket-jalan");
    await startSimulation(db, userId, "umum", 1, T0);
    expect((await getPacks(db, userId)).map((p) => p.open)).toEqual([true, false, false]);
  });

  it("semua paket berisi soal berbeda, dan mengulang paket memakai soal yang sama", async () => {
    const userId = await createUser("u-paket-isi");
    const [a, b, c] = [await kerjakan(userId, 1, 0), await kerjakan(userId, 2, 1), await kerjakan(userId, 3, 2)];
    const gabungan = new Set([...(await soalDari(a)), ...(await soalDari(b)), ...(await soalDari(c))]);
    expect(gabungan.size).toBe(330);
    expect(await soalDari(await kerjakan(userId, 1, 3))).toEqual(await soalDari(a));
  });

  it("setelah riwayat dihapus, isi Paket 1 berubah dan paket lain terkunci lagi", async () => {
    const userId = await createUser("u-paket-reset");
    const lama = await soalDari(await kerjakan(userId, 1, 0));
    await kerjakan(userId, 2, 1);
    await resetHistory(db, userId, inMinutes(2));
    expect((await getPacks(db, userId)).map((p) => p.open)).toEqual([true, false, false]);
    expect(await soalDari(await kerjakan(userId, 1, 3))).not.toEqual(lama);
  });

  it("getPacks memuat skor terakhir, dan hasil menyebut nomor paketnya", async () => {
    const userId = await createUser("u-paket-skor");
    const id = await kerjakan(userId, 1, 0);
    expect((await getPacks(db, userId))[0]).toEqual({ paket: 1, open: true, lastScore: 0 });
    expect((await getPacks(db, userId))[1]).toEqual({ paket: 2, open: true, lastScore: null });
    expect((await getPacks(db, userId))[2]).toEqual({ paket: 3, open: false, lastScore: null });
    expect((await getResult(db, userId, id, T0))?.paket).toBe(1);
  });
});
