import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
export const migrations = [
  { sql: read("./supabase-stub.sql") },
  { sql: read("../supabase/migrations/20261228000100_bakery.sql") },
];
export async function openDatabase() {
  const db = new PGlite();
  for (const m of migrations) await db.exec(m.sql);
  return db;
}
