import { z } from "zod";
import { getUser } from "@/lib/session";
import { resetHistory, startSimulation } from "@/lib/exam/attempts";
import { FORMATIONS, NotEnoughQuestionsError } from "@/lib/exam/rules";
import { noStore } from "@/lib/http";
import { db } from "@/db";

const bodySchema = z.object({ formation: z.enum(FORMATIONS) });

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return noStore(401, { error: "unauthorized" });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return noStore(400, { error: "invalid_formation" });

  try {
    const { id, resumed } = await startSimulation(
      db,
      user.id,
      parsed.data.formation,
      new Date(),
    );
    return noStore(resumed ? 200 : 201, { id });
  } catch (error) {
    if (error instanceof NotEnoughQuestionsError)
      return noStore(503, { error: "not_enough_questions" });
    throw error;
  }
}

/** Hapus riwayat simulasi yang sudah selesai milik pengguna yang login. */
export async function DELETE() {
  const user = await getUser();
  if (!user) return noStore(401, { error: "unauthorized" });
  return noStore(200, { deleted: await resetHistory(db, user.id, new Date()) });
}
