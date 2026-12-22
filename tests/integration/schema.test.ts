import { eq } from "drizzle-orm";
import { beforeEach, expect, test } from "vitest";
import { db } from "@/db";
import { user } from "@/db/auth-schema";
import { attemptItems, attempts } from "@/db/schema";
import { createUser, resetDb } from "../helpers/db";

const simulation = {
  userId: "ani",
  mode: "simulation" as const,
  formation: "umum" as const,
  endsAt: new Date("2027-01-01T01:40:00Z"),
};
const violated = (constraint: string) => ({ cause: expect.objectContaining({ constraint }) });

beforeEach(async () => {
  await resetDb();
  await createUser("ani");
});

test("menolak dua simulasi aktif untuk satu pengguna", async () => {
  await db.insert(attempts).values(simulation);
  await expect(db.insert(attempts).values(simulation)).rejects.toMatchObject(violated("one_active_simulation"));
});

test("menolak simulasi tanpa batas waktu", async () => {
  await expect(db.insert(attempts).values({ ...simulation, endsAt: null })).rejects.toMatchObject(
    violated("simulation_has_deadline"),
  );
});

test("menghapus pengguna ikut menghapus percobaan dan itemnya", async () => {
  const [attempt] = await db.insert(attempts).values(simulation).returning();
  await db.insert(attemptItems).values({
    attemptId: attempt.id,
    position: 1,
    section: "TWK",
    topic: "Integritas",
    snapshot: { stem: "s", options: [], explanation: "e" },
  });
  await db.delete(user).where(eq(user.id, "ani"));
  expect(await db.$count(attempts)).toBe(0);
  expect(await db.$count(attemptItems)).toBe(0);
});
