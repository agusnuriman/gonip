import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ userId: null as string | null }));

vi.mock("@/lib/session", () => ({
  getUser: async () =>
    state.userId ? { id: state.userId, name: state.userId } : null,
  requireUser: async () => {
    throw new Error("tidak dipakai di tes API");
  },
}));

import { DELETE as resetAttempts, POST as createAttempt } from "@/app/api/attempts/route";
import { GET as readAttempt } from "@/app/api/attempts/[id]/route";
import { PUT as putItem } from "@/app/api/attempts/[id]/items/[position]/route";
import { POST as submitAttempt } from "@/app/api/attempts/[id]/submit/route";
import { db } from "@/db";
import { questions } from "@/db/schema";
import { seedQuestions } from "@/lib/exam/seed";
import { fixtureFiles } from "../fixtures/questions";
import { createUser, resetDb } from "../helpers/db";

const RANDOM_UUID = "00000000-0000-4000-8000-000000000000";

function req(method: string, body?: unknown) {
  return new Request("http://localhost/api/attempts", {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function params(id: string): { params: Promise<{ id: string }> };
function params(
  id: string,
  position: string,
): { params: Promise<{ id: string; position: string }> };
function params(id: string, position?: string) {
  return position === undefined
    ? { params: Promise.resolve({ id }) }
    : { params: Promise.resolve({ id, position }) };
}

async function start(userId: string) {
  state.userId = userId;
  const response = await createAttempt(req("POST", { formation: "umum", paket: 1 }));
  return { response, id: ((await response.json()) as { id: string }).id };
}

beforeEach(async () => {
  state.userId = null;
  await resetDb();
  await seedQuestions(db, fixtureFiles());
});

describe("tanpa sesi", () => {
  it("semua route menjawab 401", async () => {
    expect(
      (await createAttempt(req("POST", { formation: "umum", paket: 1 }))).status,
    ).toBe(401);
    expect((await resetAttempts()).status).toBe(401);
    expect((await readAttempt(req("GET"), params(RANDOM_UUID))).status).toBe(
      401,
    );
    expect(
      (
        await putItem(
          req("PUT", { selectedKey: "A", flagged: false, revision: 0 }),
          params(RANDOM_UUID, "1"),
        )
      ).status,
    ).toBe(401);
    expect((await submitAttempt(req("POST"), params(RANDOM_UUID))).status).toBe(
      401,
    );
  });
});

describe("POST /api/attempts", () => {
  it("201 saat baru, 200 saat dilanjutkan, 400 formasi tidak sah", async () => {
    const userId = await createUser("api-1");
    const first = await start(userId);
    expect(first.response.status).toBe(201);
    expect(first.response.headers.get("Cache-Control")).toBe("no-store");

    const again = await createAttempt(req("POST", { formation: "cumlaude", paket: 1 }));
    expect(again.status).toBe(200);
    expect(((await again.json()) as { id: string }).id).toBe(first.id);

    expect(
      (await createAttempt(req("POST", { formation: "tidak-ada", paket: 1 }))).status,
    ).toBe(400);
    expect((await createAttempt(req("POST", {}))).status).toBe(400);
  });

  it("503 bila soal terbit belum cukup", async () => {
    const userId = await createUser("api-2");
    await db.execute(sql`truncate questions cascade`);
    state.userId = userId;
    const response = await createAttempt(req("POST", { formation: "umum", paket: 1 }));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "not_enough_questions" });
    const remaining = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(questions);
    expect(remaining[0]!.n).toBe(0);
  });
});

describe("GET /api/attempts/:id", () => {
  it("200 untuk pemilik, 404 untuk id asing dan bukan UUID, 410 setelah selesai", async () => {
    const userId = await createUser("api-3");
    const { id } = await start(userId);

    const ok = await readAttempt(req("GET"), params(id));
    expect(ok.status).toBe(200);
    const body = await ok.text();
    expect(body).not.toContain("points");
    expect(body).not.toContain("explanation");

    expect((await readAttempt(req("GET"), params("bukan-uuid"))).status).toBe(
      404,
    );
    expect((await readAttempt(req("GET"), params(RANDOM_UUID))).status).toBe(
      404,
    );

    const other = await createUser("api-4");
    state.userId = other;
    expect((await readAttempt(req("GET"), params(id))).status).toBe(404);

    state.userId = userId;
    expect((await submitAttempt(req("POST"), params(id))).status).toBe(204);
    expect((await readAttempt(req("GET"), params(id))).status).toBe(410);
  });
});

describe("PUT /api/attempts/:id/items/:position", () => {
  it("200 tersimpan, 409 bentrok, 400 kunci tidak sah, 404 posisi di luar jangkauan", async () => {
    const userId = await createUser("api-5");
    const { id } = await start(userId);
    const answer = { selectedKey: "A", flagged: false, revision: 0 };

    const saved = await putItem(req("PUT", answer), params(id, "1"));
    expect(saved.status).toBe(200);
    expect(await saved.json()).toMatchObject({
      position: 1,
      selectedKey: "A",
      revision: 1,
    });

    const conflict = await putItem(
      req("PUT", { ...answer, selectedKey: "B" }),
      params(id, "1"),
    );
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toMatchObject({
      selectedKey: "A",
      revision: 1,
    });

    expect(
      (
        await putItem(
          req("PUT", { ...answer, selectedKey: "F" }),
          params(id, "2"),
        )
      ).status,
    ).toBe(400);
    expect(
      (await putItem(req("PUT", { selectedKey: null }), params(id, "2")))
        .status,
    ).toBe(400);
    expect((await putItem(req("PUT", answer), params(id, "0"))).status).toBe(
      404,
    );
    expect((await putItem(req("PUT", answer), params(id, "111"))).status).toBe(
      404,
    );
    expect(
      (await putItem(req("PUT", answer), params(RANDOM_UUID, "1"))).status,
    ).toBe(404);
  });

  it("410 setelah percobaan selesai", async () => {
    const userId = await createUser("api-6");
    const { id } = await start(userId);
    expect((await submitAttempt(req("POST"), params(id))).status).toBe(204);
    const late = await putItem(
      req("PUT", { selectedKey: "A", flagged: false, revision: 0 }),
      params(id, "1"),
    );
    expect(late.status).toBe(410);
  });
});

describe("DELETE /api/attempts", () => {
  it("menghapus riwayat selesai milik pengguna dan melaporkan jumlahnya", async () => {
    const userId = await createUser("api-reset");
    const { id } = await start(userId);
    await submitAttempt(req("POST"), params(id));
    const response = await resetAttempts();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ deleted: 1 });
    expect((await readAttempt(req("GET"), params(id))).status).toBe(404);
  });
});

describe("POST /api/attempts dengan nomor paket", () => {
  it("403 bila terkunci, 400 bila nomornya tidak sah", async () => {
    state.userId = await createUser("api-paket");
    expect((await createAttempt(req("POST", { formation: "umum", paket: 2 }))).status).toBe(403);
    for (const paket of [0, 1.5, "1", undefined])
      expect((await createAttempt(req("POST", { formation: "umum", paket }))).status).toBe(400);
  });
});
