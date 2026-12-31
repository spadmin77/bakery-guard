import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const dir = new URL("../supabase/migrations/", import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const latest = "20270105000100_limits_and_controls.sql";
const db = new PGlite();
const sql = async (q) => (await db.query(q)).rows[0];
const ids = {};
const login = (role) => db.exec("reset role;set bakery.user_id='" + ids[role] + "';set role authenticated");
const size = /violates check constraint/;
try {
  await db.exec(read("./supabase-stub.sql"));
  for (const f of files.filter((f) => f < latest)) await db.exec(readFileSync(new URL(f, dir), "utf8"));
  await db.exec("alter table auth.users disable trigger user");
  for (const role of ["Owner", "Manager", "Baker", "Salesperson"]) {
    ids[role] = crypto.randomUUID();
    await db.exec(`insert into auth.users(id,email) values('${ids[role]}','${role}@test');
      insert into profiles(id,name,role) values('${ids[role]}','${role}','${role}')`);
  }
  await login("Owner");
  await sql("insert into product_menu(name,base_unit_price,status) values('Bread',5,'Confirmed')");
  const order = (note) => sql(`insert into booked_orders(product_type,customer_name,qty,unit_price,total_price,remaining_balance,delivery_date,status,created_by,additional_note)
    values('Bread','A',1,5,5,5,bakery_private.today(),'Received',auth.uid(),repeat('x',${note})) returning id`);
  const chat = (n) => sql(`insert into hub_messages(sender_id,message) values(auth.uid(),repeat('x',${n}))`);
  await chat(5000);

  // Upgrade a bakery that already holds an oversized message.
  await db.exec("reset role");
  await db.exec(readFileSync(new URL(latest, dir), "utf8"));
  assert.equal((await sql("select length(message) as n from hub_messages")).n, 5000);
  for (const f of files.filter((f) => f > latest)) await db.exec(readFileSync(new URL(f, dir), "utf8"));

  await login("Salesperson");
  await chat(2000);
  await assert.rejects(chat(2001), size);
  await order(2000);
  await assert.rejects(order(2001), size);
  await assert.rejects(sql("insert into expenses(category,amount,description,logged_by) values('transport',5,repeat('x',2001),auth.uid())"), size);

  const batch = () => sql("insert into production_batches(product_type,qty,status,submitted_by) values('Bread',10,'Pending',auth.uid()) returning id");
  const review = (id, status) => sql(`update production_batches set status='${status}' where id='${id}' returning status`);
  await login("Owner");
  const flour = await sql("insert into store_inventory(item_name,tag,uom,price,qty) values('Flour','Ingredient','kg',1,50) returning id");
  await login("Baker");
  const theirs = await batch();
  await assert.rejects(sql("insert into production_batches(product_type,qty,status,submitted_by,materials) values('Bread',1,'Pending',auth.uid(),jsonb_build_array(jsonb_build_object('id','" + flour.id + "','qty',1,'uom','kg','item_name','Flour','note',repeat('x',50000))))"), /materials_size/);
  await login("Manager");
  const own = await batch(), mistake = await batch();
  await assert.rejects(review(own.id, "Confirmed"), /row-level security/);
  assert.equal((await review(mistake.id, "Rejected")).status, "Rejected");
  assert.equal((await review(theirs.id, "Confirmed")).status, "Confirmed");
  await login("Owner");
  assert.equal((await review(own.id, "Confirmed")).status, "Confirmed");
  const ownerBatch = await batch();
  assert.equal((await review(ownerBatch.id, "Confirmed")).status, "Confirmed");

  const price = (n) => sql(`update product_menu set base_unit_price=${n} where name='Bread' returning base_unit_price`);
  await login("Manager");
  assert.equal(Number((await price(6)).base_unit_price), 6);
  await db.exec("reset role");
  const request = await sql("insert into change_requests(product_id,request_type,new_value) select id,'Price Change','9' from product_menu returning id");
  await login("Manager");
  await sql("insert into day_locks(locked_by) values(auth.uid())");
  await assert.rejects(price(7), /day is closed/);
  assert.equal(await sql("delete from day_locks returning id"), undefined);
  await assert.rejects(sql(`select approve_change('${request.id}')`), /day is closed/);
  assert.equal((await sql("update product_menu set min_stock=4,base_unit_price=6 where name='Bread' returning min_stock")).min_stock, "4");
  await login("Owner");
  assert.equal(Number((await price(7)).base_unit_price), 7);
  assert.ok(await sql("delete from day_locks returning id"));
  await login("Manager");
  assert.equal(Number((await price(8)).base_unit_price), 8);
  console.log("Text limits, upgrade of old rows, self-approval, closed-day price and owner-only reopening passed");
} finally {
  await db.close();
}
