import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const install = read("../supabase/new-client.sql");
const db = new PGlite();
try {
  await db.exec(read("./supabase-stub.sql"));
  async function rejectExisting() {
    await assert.rejects(db.exec(install), /Requires an empty project/);
    await db.exec("rollback");
  }
  await db.exec("insert into auth.users(email) values('existing@example.invalid')");
  await rejectExisting();
  assert.equal((await db.query("select email from auth.users")).rows[0].email, "existing@example.invalid");
  await db.exec("delete from auth.users");
  // Simulate a late failure and prove the entire installation rolls back.
  await assert.rejects(db.exec(install.replace(/commit;\s*$/, "select 1/0; commit;")), /division by zero/);
  await db.exec("rollback");
  await db.exec(install);
  await rejectExisting();
  await db.exec("select must_change_password, can_review_batches from public.profiles");
  await db.exec("select logo from public.business_branding");
  await db.exec("insert into bakery_private.registrations(email,name,role) values('owner@example.invalid','Owner','Owner')");
  await db.exec("insert into auth.users(email,encrypted_password,email_confirmed_at) values('owner@example.invalid','fixture',now())");
  await db.exec("select bakery_private.activate_owner(id) from auth.users");
  assert.deepEqual((await db.query("select role, active from public.profiles")).rows, [{ role: "Owner", active: true }]);
  console.log("Combined install, rollback, occupied project guards and owner activation passed");
} finally {
  await db.close();
}
