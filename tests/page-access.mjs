import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { db, sql, owner, baker, sales, login } from "./fixture.mjs";

const migrate = (file) => db.exec(readFileSync("supabase/migrations/" + file + ".sql", "utf8"));
const manager = crypto.randomUUID();
try {
  await db.exec("reset role");
  await db.exec(`insert into bakery_private.registrations values('manager@test','Manager','Baker');
    insert into auth.users values('${manager}','manager@test',now());`);
  await migrate("20261230000100_password_setup");
  await migrate("20261231000100_business_branding");
  await migrate("20270101000100_manager");
  await migrate("20270102000100_batch_permissions");
  await db.exec(`update profiles set role='Manager',can_review_batches=false where id='${manager}'`);
  const profiles = () => db.query("select id,role,active,can_review_batches from profiles order by id");
  const before = await profiles();
  await migrate("20270103000100_page_access");
  assert.deepEqual((await profiles()).rows, before.rows);
  await login(owner);
  for (const [id, count] of [[manager, 11], [baker, 7], [sales, 6]]) {
    assert.equal((await sql(`select cardinality(page_access) as n from profiles where id='${id}'`)).n, count);
  }
  const change = (id, page, enabled) => sql(`select set_page_access('${id}','${page}',${enabled})`);
  await assert.rejects(change(owner, "expenses", false), /Staff member required/);
  await assert.rejects(change(baker, "staff", true), /Invalid page/);
  await change(sales, "cashier", false);
  await change(sales, "orders", false);
  await change(sales, "waste", false);
  await change(baker, "cashier", true);
  await change(baker, "production", false);
  await change(manager, "financials", false);
  const sell = "select record_stock(gen_random_uuid(),'Bread',1,5,null,null,bakery_private.today())";
  await login(sales);
  await assert.rejects(sql(sell), /Access denied/);
  await assert.rejects(sql(sell.replace("5,null", "5,'Damaged'")), /Access denied/);
  await assert.rejects(sql("select advance_order(gen_random_uuid(),'Ready',bakery_private.today())"), /Access denied/);
  await login(baker);
  await assert.rejects(sql("insert into production_batches(product_type,qty,status,submitted_by) values('Bread',5,'Pending',auth.uid())"), /row-level security/);
  await login(owner);
  await sql("insert into production_batches(product_type,qty,status,submitted_by) values('Bread',5,'Pending',auth.uid())");
  await sql("update production_batches set status='Confirmed'");
  await sql("insert into petty_cash(type,amount) values('In',25)");
  await login(manager);
  assert.equal(await sql("select * from petty_cash"), undefined);
  await login(baker);
  await sql(sell);
  assert.equal((await sql("select qty from production_batches")).qty, 4);
  console.log("Existing accounts, page overrides and database authorization passed");
} finally {
  await db.close();
}
