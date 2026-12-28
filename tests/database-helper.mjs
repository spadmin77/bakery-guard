import { PGlite } from "@electric-sql/pglite";
import { migrate, migrations } from "../server/schema.mjs";
export { migrations };
export async function openDatabase(path) {
  const db = new PGlite(path);
  try {
    await migrate(db);
    return db;
  } catch (e) {
    await db.close();
    throw e;
  }
}
