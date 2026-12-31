// The single database file: new installs, upgrades from every earlier version, and safe reruns.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const install = read("../supabase/database.sql");
const files = readdirSync(new URL("../supabase/migrations/", import.meta.url)).filter((f) => f.endsWith(".sql")).sort();
const migration = (file) => read("../supabase/migrations/" + file);
const start = async () => {
  const db = new PGlite();
  await db.exec(read("./supabase-stub.sql"));
  return db;
};
const run = async (db) => (await db.exec(install)).at(-1).rows[0];

// Everything that decides behaviour: columns, rules, functions, triggers, indexes and access.
async function structure(db) {
  const rows = async (q) => (await db.query(q)).rows.map((r) => JSON.stringify(r)).sort();
  const ours = "nspname in ('public','bakery_private')";
  return {
    columns: await rows(`select c.oid::regclass::text t,c.relkind::text,c.relrowsecurity,c.relacl::text,a.attname,format_type(a.atttypid,a.atttypmod) type,a.attnotnull,a.attacl::text,pg_get_expr(d.adbin,d.adrelid) def
      from pg_class c join pg_namespace n on n.oid=c.relnamespace join pg_attribute a on a.attrelid=c.oid and a.attnum>0 and not a.attisdropped
      left join pg_attrdef d on d.adrelid=c.oid and d.adnum=a.attnum where ${ours}`),
    constraints: await rows(`select conrelid::regclass::text t,conname,pg_get_constraintdef(c.oid) def,convalidated from pg_constraint c join pg_namespace n on n.oid=connamespace where ${ours}`),
    policies: await rows("select * from pg_policies"),
    functions: await rows(`select p.oid::regprocedure::text f,pg_get_functiondef(p.oid) def,proacl::text from pg_proc p join pg_namespace n on n.oid=pronamespace where ${ours}`),
    triggers: await rows("select tgrelid::regclass::text t,pg_get_triggerdef(oid) def,tgenabled::text from pg_trigger where not tgisinternal"),
    indexes: await rows(`select indexdef from pg_indexes where schemaname in ('public','bakery_private')`),
    realtime: await rows("select schemaname,tablename from pg_publication_tables"),
    schemas: await rows(`select nspname,nspacl::text from pg_namespace where ${ours}`),
    keys: await rows("select * from bakery_private.permission_keys"),
    roles: await rows("select role,permission,allowed from public.role_permissions"),
  };
}

async function newProject() {
  const db = await start();
  const rejectOccupied = async () => {
    await assert.rejects(db.exec(install), /Requires an empty project/);
    await db.exec("rollback");
  };
  await db.exec("insert into auth.users(email) values('existing@example.invalid')");
  await rejectOccupied();
  assert.equal((await db.query("select email from auth.users")).rows[0].email, "existing@example.invalid");
  await db.exec("delete from auth.users; create table public.other(id int)");
  await rejectOccupied();
  await db.exec("drop table public.other");
  // Simulate a late failure and prove the entire installation rolls back.
  const failing = install.replace(/\ncommit;\n/, "\nselect 1/0;\ncommit;\n");
  assert.notEqual(failing, install);
  await assert.rejects(db.exec(failing), /division by zero/);
  await db.exec("rollback");
  assert.equal((await db.query("select to_regclass('public.profiles') as t")).rows[0].t, null);
  assert.deepEqual(await run(db), { result: "New installation complete", parts_added: files.length });
  await db.exec("insert into bakery_private.registrations(email,name,role) values('owner@example.invalid','Owner','Owner')");
  await db.exec("insert into auth.users(email,encrypted_password,email_confirmed_at) values('owner@example.invalid','fixture',now())");
  await db.exec("select bakery_private.activate_owner(id) from auth.users");
  assert.deepEqual((await db.query("select role, active from public.profiles")).rows, [{ role: "Owner", active: true }]);
  // Running it again keeps the business and everything the owner changed.
  await db.exec("update public.role_permissions set allowed=not allowed where role='Baker' and permission='waste'");
  const before = await structure(db);
  assert.deepEqual(await run(db), { result: "Already up to date. Nothing was changed", parts_added: 0 });
  assert.deepEqual(await structure(db), before);
  await db.close();
}

// Build the history once and copy the database at each version.
const versions = [await start()];
for (const file of files) {
  const next = await versions.at(-1).clone();
  await next.exec(migration(file));
  versions.push(next);
}
const expected = await structure(versions.at(-1));
async function upgrade(count) {
  const db = versions[count];
  if (count) {
    await db.exec(`alter table auth.users disable trigger user;
      insert into auth.users(id,email) values('00000000-0000-4000-8000-000000000001','baker@example.invalid');
      insert into public.profiles(id,name,role) values('00000000-0000-4000-8000-000000000001','Abel','Baker');
      alter table auth.users enable trigger user;`);
  }
  const { parts_added } = await run(db);
  assert.equal(parts_added, files.length - count, "parts added from version " + count);
  const result = await structure(db);
  for (const [part, rows] of Object.entries(expected)) assert.deepEqual(result[part], rows, part + " from version " + count);
  if (count) assert.equal((await db.query("select name from public.profiles")).rows[0].name, "Abel");
  await db.close();
}
async function missingPart() {
  const db = await start();
  for (const file of files.slice(0, 5)) await db.exec(migration(file));
  await db.exec("create table public.role_permissions(id int)");
  await assert.rejects(db.exec(install), /Part 10 is installed but part 9 is missing/);
  await db.exec("rollback");
  assert.equal((await db.query("select to_regclass('bakery_private.report_limits') as t")).rows[0].t, null);
  await db.close();
}
await Promise.all([newProject(), missingPart(), (async () => { for (const count of versions.keys()) await upgrade(count); })()]);
console.log("PASS new install, rollback, reruns and upgrades from all " + files.length + " earlier versions");
