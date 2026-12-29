import { openDatabase, migrations } from "./database-helper.mjs";
import assert from "node:assert/strict";
const db = await openDatabase();
const sql = async (query) => (await db.query(query)).rows[0];
const owner = crypto.randomUUID(),
  baker = crypto.randomUUID(),
  sales = crypto.randomUUID();
await assert.rejects(db.exec(migrations[1].sql), /empty project/);
await db.exec(`insert into bakery_private.registrations values('owner@test','A','Owner'),('sales@test','S','Salesperson'),('baker@test','B','Baker');
insert into auth.users values('${owner}','owner@test',now()),('${baker}','baker@test',now()),('${sales}','sales@test',now());
set role anon;`);
await assert.rejects(sql("select * from profiles"), /permission denied/);
const login = (id) =>
  db.exec("reset role;set role authenticated;set bakery.user_id='" + id + "'");
await login(owner);
await sql(
  "insert into product_menu(name,base_unit_price,status) values('Bread',5,'Confirmed')",
);
export { db, sql, owner, baker, sales, login };
