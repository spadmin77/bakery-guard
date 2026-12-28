import { readFileSync, readdirSync } from "node:fs";
const dir = new URL("./migrations/", import.meta.url);
export const migrations = readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((name) => ({
    name,
    sql: readFileSync(new URL(name, dir), "utf8").replace(/^\uFEFF/, ""),
  }));
export async function migrate(db) {
  await db.transaction(async (tx) => {
    await tx.query("select pg_advisory_xact_lock(791235)");
    if (
      !(
        await tx.query("select to_regclass('public.bakery_migrations') as name")
      ).rows[0].name &&
      (
        await tx.query(
          "select 1 from pg_tables where schemaname in ('public','auth','bakery_private') limit 1",
        )
      ).rows.length
    )
      throw Error("Use a dedicated empty database");
    await tx.exec(
      "create table if not exists bakery_migrations(name text primary key, applied_at timestamptz default now())",
    );
    for (const m of migrations) {
      if (
        (
          await tx.query("select name from bakery_migrations where name=$1", [
            m.name,
          ])
        ).rows.length
      )
        continue;
      await tx.exec(m.sql);
      await tx.query("insert into bakery_migrations(name) values($1)", [
        m.name,
      ]);
    }
    const settings = JSON.parse(
      readFileSync(new URL("../business.json", import.meta.url), "utf8"),
    );
    await tx.query("update bakery_private.settings set zone=$1,cutoff=$2", [
      settings.timeZone,
      settings.cutoffHour,
    ]);
    await tx.query("select bakery_private.today()");
  });
}
