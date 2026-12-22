import { z } from "zod";
import { getUser } from "@/lib/session";
import { saveItem } from "@/lib/exam/attempts";
import { OPTION_KEYS } from "@/lib/exam/question";
import { BLUEPRINT } from "@/lib/exam/rules";
import { isUuid, noStore } from "@/lib/http";
import { db } from "@/db";

const TOTAL_ITEMS = BLUEPRINT.reduce((sum, b) => sum + b.count, 0);

const bodySchema = z.object({
  selectedKey: z.enum(OPTION_KEYS).nullable(),
  flagged: z.boolean(),
  revision: z.int().min(0),
});

export async function PUT(
  req: Request,
  ctx: { params: Promise<{ id: string; position: string }> },
) {
  const user = await getUser();
  if (!user) return noStore(401, { error: "unauthorized" });

  const { id, position: rawPosition } = await ctx.params;
  if (!isUuid(id)) return noStore(404, { error: "not_found" });

  const position = Number(rawPosition);
  if (!Number.isInteger(position) || position < 1 || position > TOTAL_ITEMS) {
    return noStore(404, { error: "not_found" });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return noStore(400, { error: "invalid_answer" });

  const result = await saveItem(
    db,
    user.id,
    id,
    position,
    parsed.data,
    new Date(),
  );
  if (!result) return noStore(404, { error: "not_found" });
  if (result.status === "finished") return noStore(410, { error: "finished" });
  return noStore(result.status === "conflict" ? 409 : 200, result.item);
}
