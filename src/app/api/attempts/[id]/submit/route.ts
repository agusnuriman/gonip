import { getUser } from "@/lib/session";
import { submitAttempt } from "@/lib/exam/attempts";
import { isUuid, noStore } from "@/lib/http";
import { db } from "@/db";

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const user = await getUser();
  if (!user) return noStore(401, { error: "unauthorized" });

  const { id } = await ctx.params;
  if (!isUuid(id)) return noStore(404, { error: "not_found" });

  const result = await submitAttempt(db, user.id, id, new Date());
  if (!result) return noStore(404, { error: "not_found" });
  return noStore(204);
}
