import { sql } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/auth-schema";

export async function resetDb() {
  await db.execute(sql`truncate "user", questions, attempts, attempt_items cascade`);
}

export async function createUser(id: string) {
  await db.insert(user).values({ id, name: id, email: `${id}@contoh.test` });
  return id;
}
