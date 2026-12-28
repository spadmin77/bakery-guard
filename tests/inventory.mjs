import assert from "node:assert/strict";
import { db, sql, owner, baker, sales, login } from "./fixture.mjs";
import { operation } from "../server/operations.mjs";
try {
  const id = crypto.randomUUID();
  const material = {
    item_name: "Flour",
    uom: "kg",
    qty: 3.5,
    tag: "Ingredient",
    price: 2,
  };
  const table = "store_inventory";
  await operation(db, { action: "insert", table, value: { ...material, id } });
  const amount = async () =>
    Number((await sql("select qty from store_inventory")).qty);
  await login(baker);
  async function submit(qty) {
    return (
      await operation(db, {
        action: "insert",
        table: "production_batches",
        value: {
          product_type: "Bread",
          qty: 4,
          status: "Pending",
          submitted_by: baker,
          materials: [{ id, item_name: "Flour", uom: "kg", qty }],
        },
      })
    ).id;
  }
  const first = await submit(2.25),
    second = await submit(2),
    declined = await submit(1);
  assert.equal(await amount(), 3.5);
  await assert.rejects(submit(-2), /available/);
  await login(owner);
  const review = (key, status = "Confirmed") =>
    operation(db, {
      action: "update",
      table: "production_batches",
      id: key,
      value: { status },
    });
  await review(declined, "Rejected");
  assert.equal(await amount(), 3.5);
  await review(first);
  assert.equal(await amount(), 1.25);
  await assert.rejects(review(second), /available/);
  assert.equal(
    (
      await sql(
        "select count(*)::int as n from production_batches where status='Confirmed'",
      )
    ).n,
    1,
  );
  await assert.rejects(
    operation(db, {
      action: "update",
      table,
      id,
      value: { qty: 10, version: 0 },
    }),
    /changed/,
  );
  await operation(db, {
    action: "update",
    table,
    id,
    value: { qty: 10, version: 1 },
  });
  await review(second);
  assert.equal(await amount(), 8);
  await login(sales);
  assert.equal(await sql("select * from store_inventory"), undefined);
  const sale = await sql(
    "select record_stock(gen_random_uuid(),'Bread',2,5,null,null,bakery_private.today()) as id",
  );
  await login(owner);
  assert.equal(await amount(), 8);
  assert.equal(
    Number(
      (
        await sql(
          "select sum(qty) as n from production_batches where status='Confirmed'",
        )
      ).n,
    ),
    6,
  );
  assert.ok(sale.id);
  console.log(
    "Material validation, approvals, rollback, replenishment, stale edits, permissions and sale passed",
  );
} finally {
  await db.close();
}
