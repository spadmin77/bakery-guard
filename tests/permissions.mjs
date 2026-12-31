// Every permission, enforced by the database for every role.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const files = readdirSync(new URL("../supabase/migrations/", import.meta.url)).filter((f) => f.endsWith(".sql")).sort();
const upgrade = "20270107000100_permissions.sql";
const run = (f) => db.exec(read("../supabase/migrations/" + f));
const db = new PGlite();
const sql = async (q) => (await db.query(q)).rows[0];
const ids = {};
const login = (who) => db.exec("reset role;set bakery.user_id='" + ids[who] + "';set role authenticated");
const staff = ["Manager", "Baker", "Salesperson"];
const allowed = async (q) => {
  // Try the action, then undo it, so checks never affect each other.
  await db.exec("savepoint attempt");
  try {
    return (await db.query(q)).rows.length > 0;
  } catch (e) {
    if (!/row-level security|Access denied|cannot change prices|Owner|Baker required|Cashier required/.test(e.message)) throw e;
    return false;
  } finally {
    await db.exec("rollback to savepoint attempt");
  }
};

try {
  await db.exec(read("./supabase-stub.sql"));
  for (const f of files.filter((f) => f < upgrade)) await run(f);
  await db.exec("alter table auth.users disable trigger user");
  for (const [who, role] of [["Owner", "Owner"], ...staff.map((r) => [r, r]), ["Custom", "Baker"], ["Limited", "Manager"]]) {
    ids[who] = crypto.randomUUID();
    await db.exec(`insert into auth.users(id,email) values('${ids[who]}','${who}@test');
      insert into profiles(id,name,role) values('${ids[who]}','${who}','${role}')`);
  }
  await login("Owner");
  await sql(`select set_page_access('${ids.Custom}','cashier',true)`);
  await sql(`select set_page_access('${ids.Custom}','waste',false)`);
  await sql(`select set_batch_permission('${ids.Limited}',false)`);
  await sql("insert into product_menu(name,base_unit_price,status) values('Bread',5,'Confirmed')");
  await sql("insert into store_inventory(item_name,tag,uom,price,qty) values('Flour','Ingredient','kg',1,50)");
  await sql("insert into production_targets(product_type,target_qty) values('Bread',9)");
  for (const [status, qty] of [["Confirmed", 40], ["Confirmed", 3], ["Pending", 2]]) {
    const { id } = await sql(`insert into production_batches(product_type,qty,status,submitted_by) values('Bread',${qty},'Pending',auth.uid()) returning id`);
    if (status === "Confirmed") await sql(`update production_batches set status='Confirmed' where id='${id}'`);
  }
  const order = () => sql("insert into booked_orders(product_type,customer_name,qty,unit_price,total_price,remaining_balance,delivery_date,status,created_by) values('Bread','A',1,5,5,5,bakery_private.today(),'Received',auth.uid()) returning id");
  const [received, ready] = [(await order()).id, (await order()).id];
  for (const from of ["Received", "In Progress"]) await sql(`select advance_order('${ready}','${from}',bakery_private.today())`);
  const sale = crypto.randomUUID();
  await sql(`select record_stock('${sale}','Bread',1,5,null,null,bakery_private.today())`);

  const day = "bakery_private.today()";
  const actions = {
    "sales.record": `select record_stock(gen_random_uuid(),'Bread',1,5,null,null,${day})`,
    "sales.history": `select * from sales_records where id='${sale}'`,
    "sales.reverse": `select reverse_sale('${sale}')`,
    "orders.create": `insert into booked_orders(product_type,customer_name,qty,unit_price,total_price,remaining_balance,delivery_date,status,created_by) values('Bread','B',1,5,5,5,${day},'Received',auth.uid()) returning id`,
    "orders.prepare": `select advance_order('${received}','Received',${day})`,
    "orders.complete": `select advance_order('${ready}','Ready',${day})`,
    "batches.submit": "insert into production_batches(product_type,qty,status,submitted_by) values('Bread',2,'Pending',auth.uid()) returning id",
    "batches.review": "update production_batches set status='Confirmed' where status='Pending' returning id",
    "batches.delete": "delete from production_batches where produced_qty=3 returning id",
    "targets.manage": "update production_targets set target_qty=10 returning id",
    "products.manage": "update product_menu set min_stock=2 returning id",
    "products.price": "update product_menu set base_unit_price=6 returning id",
    "inventory.add": "insert into store_inventory(item_name,tag,uom,price,qty) values('Salt','Ingredient','kg',1,5)",
    "inventory.edit": "update store_inventory set qty=49 returning id",
    "waste.record": `select record_stock(gen_random_uuid(),'Bread',1,null,'Damaged',null,${day})`,
    "expenses.record": "insert into expenses(category,amount,logged_by) values('transport',5,auth.uid())",
    "petty.record": "insert into petty_cash(type,amount) values('In',5) returning id",
    "day.close": "insert into day_locks(locked_by) values(auth.uid()) returning id",
    "chat.send": "insert into hub_messages(sender_id,message) values(auth.uid(),'Hi')",
    "staff.manage": "select prepare_staff('new@test','New','Baker')",
    "branding.manage": "update business_branding set business_name='Test' returning *",
  };
  // Row counts from plain inserts are empty, so read the row back.
  for (const key of ["inventory.add", "expenses.record", "chat.send"]) actions[key] += " returning id";
  const everything = async (who) => {
    await db.exec("reset role;begin");
    await login(who);
    const result = {};
    for (const [key, q] of Object.entries(actions)) result[key] = await allowed(q);
    await db.exec("rollback;reset role");
    return result;
  };
  const people = ["Owner", ...staff, "Custom", "Limited"];
  const before = {};
  for (const who of people) before[who] = await everything(who);

  await db.exec("reset role");
  await run(upgrade);
  for (const who of people) {
    const after = await everything(who);
    // Checkout used to expose every sale to anyone with that page.
    if (["Salesperson", "Custom"].includes(who)) before[who]["sales.history"] = false;
    assert.deepEqual(after, before[who], who + " keeps the same access");
  }
  assert.ok(Object.values(before.Owner).every(Boolean));
  const profile = async (who) => {
    await db.exec("reset role");
    return sql(`select permission_overrides as own,permissions as all,page_access as pages,can_review_batches as reviews from profiles where id='${ids[who]}'`);
  };
  assert.deepEqual((await profile("Custom")).own, { cashier: true, waste: false });
  assert.deepEqual((await profile("Limited")).own, { "batches.review": false });
  assert.deepEqual((await profile("Baker")).own, {});

  // Turn each action on alone, then off alone, for every role. Nothing else may change.
  const parents = Object.fromEntries((await db.query("select key,requires from bakery_private.permission_keys")).rows.map((r) => [r.key, r.requires]));
  for (const key of Object.keys(actions)) assert.ok(key in parents, key);
  assert.deepEqual(Object.keys(parents).filter((k) => k.includes(".") && !(k in actions)), ["day.reopen"]);
  const app = read("../src/lib/permissions.ts") + read("../src/lib/pages.ts").replace(/^ {2}(\w+):/gm, '"$1":');
  for (const key of Object.keys(parents)) assert.ok(app.includes('"' + key + '":'), key + " is missing from the app");
  const setRole = async (role, key, on) => { await login("Owner"); await sql(`select set_role_permission('${role}','${key}',${on})`); };
  for (const role of staff) {
    const saved = (await db.query("reset role"), await db.query(`select permission,allowed from role_permissions where role='${role}'`)).rows;
    for (const { permission } of saved) await setRole(role, permission, false);
    assert.ok(Object.values(await everything(role)).every((x) => !x), role + " with everything off");
    for (const key of Object.keys(actions)) {
      const chain = [key];
      while (parents[chain[0]]) chain.unshift(parents[chain[0]]);
      await setRole(role, key, true);
      if (chain.length > 1) assert.equal((await everything(role))[key], false, key + " needs its page");
      for (const k of chain) await setRole(role, k, true);
      const now = await everything(role);
      // The Financials page lists every sale.
      const reads = (k) => k === "sales.history" && chain.includes("financials");
      for (const other of Object.keys(actions)) assert.equal(now[other], chain.includes(other) || reads(other), role + ": " + other + " with " + chain);
      for (const k of chain) await setRole(role, k, false);
    }
    for (const { permission, allowed: on } of saved) await setRole(role, permission, on);
  }

  // Personal choices survived all of that. Choosing the role's own setting clears one.
  assert.deepEqual((await profile("Custom")).own, { cashier: true, waste: false });
  await login("Owner");
  await sql(`select set_person_permission('${ids.Custom}','waste',true)`);
  assert.deepEqual((await profile("Custom")).own, { cashier: true });
  await login("Owner");
  await sql(`select set_person_permission('${ids.Custom}','waste',false)`);
  await setRole("Baker", "waste", false);
  await login("Owner");
  await sql(`select set_person_permission('${ids.Baker}','waste',true)`);
  assert.ok((await profile("Baker")).pages.includes("waste"));
  assert.ok(!(await profile("Custom")).pages.includes("waste"));
  await login("Owner");
  await sql(`select reset_person_permissions('${ids.Baker}')`);
  assert.ok(!(await profile("Baker")).pages.includes("waste"));

  // Reopening, and a closed day still blocks prices for everyone but the owner.
  await login("Manager");
  await sql("insert into day_locks(locked_by) values(auth.uid())");
  assert.equal(await sql("delete from day_locks returning id"), undefined);
  await assert.rejects(sql("update product_menu set base_unit_price=8 returning id"), /day is closed/);
  await setRole("Salesperson", "day.reopen", true);
  await login("Salesperson");
  assert.ok(await sql("delete from day_locks returning id"));

  // No one can raise their own access, whatever they were given.
  for (const { permission } of (await db.exec("reset role"), await db.query("select distinct permission from role_permissions")).rows)
    await setRole("Baker", permission, true);
  await login("Baker");
  await assert.rejects(sql(`select set_role_permission('Baker','stock',false)`), /Owner required/);
  await assert.rejects(sql(`select set_person_permission(auth.uid(),'stock',false)`), /Owner required/);
  await assert.rejects(sql("select reset_person_permissions(auth.uid())"), /Owner required/);
  for (const set of ["permissions='{}'", "permission_overrides='{}'", "role='Owner'"])
    await assert.rejects(sql(`update profiles set ${set} where id=auth.uid()`), /permission denied/);
  await assert.rejects(sql("update role_permissions set allowed=true"), /permission denied/);
  assert.equal(await sql("select * from role_permissions"), undefined);
  // Staff management covers bakers and salespeople, never managers, the owner or oneself.
  assert.deepEqual((await db.query("select distinct role from profiles order by role")).rows.map((r) => r.role), ["Baker", "Salesperson"]);
  await sql(`select manage_staff('${ids.Salesperson}','Renamed',true)`);
  for (const who of ["Baker", "Manager", "Owner"])
    await assert.rejects(sql(`select manage_staff('${ids[who]}','X',false)`), /cannot edit/);
  await assert.rejects(sql("select prepare_staff('boss@test','Boss','Manager')"), /Owner/);
  // They still cannot approve their own batch.
  const own = await sql("insert into production_batches(product_type,qty,status,submitted_by) values('Bread',2,'Pending',auth.uid()) returning id");
  await assert.rejects(sql(`update production_batches set status='Confirmed' where id='${own.id}'`), /row-level security/);
  await login("Owner");
  await assert.rejects(sql("select set_role_permission('Owner','stock',false)"), /Invalid permission/);
  await assert.rejects(sql("select set_role_permission('Baker','permissions',true)"), /Invalid permission/);
  await assert.rejects(sql(`select set_person_permission('${ids.Owner}','stock',false)`), /Staff member required/);
  await db.exec("reset role;set role anon");
  await assert.rejects(sql("select * from role_permissions"), /permission denied/);
  console.log("Unchanged access after upgrade, every switch in every role, personal exceptions and no self-promotion passed");
} finally {
  await db.close();
}
