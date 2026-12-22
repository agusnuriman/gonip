import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as authSchema from "./auth-schema";
import * as schema from "./schema";

function connect() {
  return drizzle(new Pool({ connectionString: process.env.DATABASE_URL }), {
    schema: { ...schema, ...authSchema },
  });
}

// Hot reload memuat ulang modul ini; koneksi lama dipakai lagi supaya tidak menumpuk.
const cache = globalThis as { gonipDb?: ReturnType<typeof connect> };

export const db = (cache.gonipDb ??= connect());
export type Db = typeof db;
