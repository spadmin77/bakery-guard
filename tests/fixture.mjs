import { openDatabase, migrations } from "./database-helper.mjs";
import assert from "node:assert/strict";
const db = await openDatabase();
const sql = async (query) => (await db.query(query)).rows[0];
const owner = crypto.randomUUID(),
  baker = crypto.randomUUID(),
  sales = crypto.randomUUID();
await assert.rejects(db.exec(migrations[1].sql), /empty project/);
await db.exec(`insert into auth.users(id,email,salt,password_hash) values('${owner}','a','x','x'),('${baker}','b','x','x'),('${sales}','c','x','x');
insert into profiles(id,name,role) values ('${owner}','A','Owner'),('${sales}','S','Salesperson'),('${baker}','B','Baker');
set role bg_anon;`);
await assert.rejects(sql("select * from profiles"), /permission denied/);
const login = (id) =>
  db.exec("reset role;set role bg_authenticated;set bakery.user_id='" + id + "'");
await login(owner);
await sql(
  "insert into product_menu(name,base_unit_price,status) values('Bread',5,'Confirmed')",
);
export { db, sql, owner, baker, sales, login };
