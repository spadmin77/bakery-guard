import assert from "node:assert/strict";
import { db, sql, owner, baker, sales, login } from "./fixture.mjs";
// Supabase owns credentials. Only approved email addresses get profiles.
await db.exec("reset role");
await assert.rejects(
  sql("insert into auth.users(email) values('unknown@example.invalid')"),
  /not been approved/,
);
await login(baker);
await assert.rejects(
  sql("select allow_staff('new@example.invalid','New','Baker')"),
  /Owner/,
);
await login(owner);
await assert.rejects(
  sql("select allow_staff('new@example.invalid','New','Owner')"),
  /Owner/,
);
await sql("select allow_staff('new@example.invalid','New','Salesperson')");
await db.exec("reset role");
const pending = (
  await sql(
    "insert into auth.users(email) values('new@example.invalid') returning id",
  )
).id;
assert.equal(
  await sql(`select role from profiles where id='${pending}'`),
  undefined,
);
await sql(
  `update auth.users set email_confirmed_at=now() where id='${pending}'`,
);
assert.equal(
  (await sql(`select role from profiles where id='${pending}'`)).role,
  "Salesperson",
);
assert.equal(
  await sql(
    "select role from bakery_private.registrations where email='new@example.invalid'",
  ),
  undefined,
);
console.log("Approval and verified-email activation passed");
await login(baker);
await assert.rejects(
  sql("update profiles set role='Owner'"),
  /permission denied/,
);
assert.equal(
  await sql("update product_menu set base_unit_price=1 returning name"),
  undefined,
);
for (const qty of [40, 60])
  await sql(
    `insert into production_batches(product_type,qty,status,submitted_by) values('Bread',${qty},'Pending',auth.uid())`,
  );
await login(owner);
await sql("update production_batches set status='Confirmed'");
const op = crypto.randomUUID();
const stock = (qty, id = crypto.randomUUID(), kind = "null") =>
  sql(
    `select record_stock('${id}','Bread',${qty},5,${kind},null,bakery_private.today())`,
  );
const check = async (qty, count) => {
  assert.deepEqual(
    await sql(
      "select sum(qty)::int as qty,sum(produced_qty)::int as produced from production_batches",
    ),
    { qty, produced: 100 },
  );
  assert.equal(
    (
      await sql(
        "select count(*)::int n from sales_records where reversed_at is null",
      )
    ).n,
    count,
  );
};
await login(baker);
await assert.rejects(stock(1), /Access denied/);
await login(sales);
await stock(55, op);
await stock(55, op);
await check(45, 1);
await assert.rejects(stock(46), /Insufficient stock/);
await check(45, 1);
await assert.rejects(sql(`select reverse_sale('${op}')`), /Access denied/);
await login(owner);
await sql(`select reverse_sale('${op}')`);
await sql(`select reverse_sale('${op}')`);
await check(100, 0);
await stock(5, crypto.randomUUID(), "'Expired'");
await check(95, 0);
const order = await sql(
  "insert into booked_orders(product_type,qty,customer_name,unit_price,total_price,advance_payment,remaining_balance,delivery_date,status,created_by) values('Bread',3,'Test',5,15,4,11,current_date,'Received',auth.uid()) returning id",
);
for (const state of ["Received", "In Progress", "Ready", "Ready"])
  await sql(
    `select advance_order('${order.id}','${state}',bakery_private.today())`,
  );
await check(95, 1);
await sql("insert into day_locks(locked_by) values(auth.uid())");
await assert.rejects(stock(1), /closed/);
await sql("delete from day_locks");
await stock(95);
await assert.rejects(stock(1), /Insufficient/);
await check(0, 2);
await db.exec(
  `reset role;update profiles set active=false where id='${sales}'`,
);
await login(sales);
assert.equal(await sql("select * from profiles"), undefined);
await assert.rejects(stock(1), /Access denied/);
await login(owner);
await sql(`select manage_staff('${sales}','S',true)`);
assert.equal(
  (await sql("select business_clock() as settings")).settings.cutoff,
  0,
);
assert.equal(
  (await sql("select remaining_balance::int balance from booked_orders"))
    .balance,
  0,
);
await login(sales);
await assert.rejects(
  sql(`select manage_staff('${owner}','Oops',false)`),
  /Owner/,
);
await sql(
  "insert into hub_messages(sender_name,message) values('Fake','test')",
);
assert.equal(
  (await sql("select sender_name from hub_messages")).sender_name,
  "S",
);
await db.close();
console.log(
  "Fresh schema, roles, stock rollback, retry, reversal, waste, order, day lock and suspension passed.",
);
