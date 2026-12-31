// Selling several products at once: database rules, then the cart in a real browser.
import { chromium, expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import { createApp } from "./service.mjs";
import { openDatabase } from "./database-helper.mjs";

const db = await openDatabase();
const password = crypto.randomUUID();
const server = createApp(db, password).listen(5189, "127.0.0.1");
const origin = "http://127.0.0.1:5189";
const sql = async (q) => (await db.query(q)).rows[0];
for (const [name, role] of [["owner", "Owner"], ["sara", "Salesperson"], ["abel", "Salesperson"], ["baker", "Baker"]])
  await db.exec(`insert into bakery_private.registrations values('${name}@example.invalid','${name}','${role}');
    insert into auth.users(email,email_confirmed_at) values('${name}@example.invalid',now())`);
const dir = new URL("../supabase/migrations/", import.meta.url);
for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort().slice(1))
  await db.exec(readFileSync(new URL(f, dir), "utf8"));
const id = async (name) => (await sql(`select id from profiles where name='${name}'`)).id;
const people = { sara: await id("sara"), abel: await id("abel"), baker: await id("baker"), owner: await id("owner") };
await db.exec(`insert into product_menu(name,base_unit_price,status) values('Bread',5,'Confirmed'),('Cake',50,'Confirmed'),('Roll',2.5,'Confirmed');
  insert into production_batches(product_type,qty,status,submitted_by) values('Bread',4,'Pending','${people.owner}'),('Bread',16,'Pending','${people.owner}'),('Cake',3,'Pending','${people.owner}'),('Roll',30,'Pending','${people.owner}');
  update production_batches set status='Confirmed';`);
const stock = async () => (await sql("select jsonb_object_agg(product_type,n) as s from (select product_type,sum(qty)::int n from production_batches group by 1) x")).s;
const saved = async () => (await sql("select count(*)::int as n from sales_records")).n;
const line = (product, units, price, key = crypto.randomUUID()) => ({ id: key, product, units, price });
const sell = (who, op, items, day = "bakery_private.today()") =>
  db.transaction(async (tx) => {
    await tx.exec(`set local role authenticated; set local bakery.user_id='${people[who]}'`);
    return (await tx.query(`select record_sale($1,$2,${day}) as r`, [op, items])).rows[0].r;
  });

// Database: every line or none, once only, and only with permission.
const before = await stock(), op = crypto.randomUUID();
const basket = [line("Cake", 2, 50), line("Bread", 6, 5)];
for (const [who, items, error, day] of [
  ["sara", [line("Bread", 2, 5), line("Cake", 4, 50)], /Cake: Insufficient stock/],
  ["sara", [line("Bread", 2, 5), line("Cake", 1, 49)], /Cake: Price changed/],
  ["sara", [line("Bread", 2, 5), line("Pie", 1, 5)], /Pie: not available/],
  ["sara", [line("Bread", 2, 5), line("Cake", 0, 50)], /Cake: Invalid quantity/],
  ["sara", [line("Bread", 2, 5), line("Bread", 1, 5)], /Invalid sale/],
  ["sara", [], /Invalid sale/],
  ["sara", { product: "Bread" }, /Invalid sale/],
  ["sara", basket, /day is closed/, "bakery_private.today()-1"],
  ["baker", basket, /Access denied/],
]) await expect(sell(who, crypto.randomUUID(), items, day)).rejects.toThrow(error);
expect(await stock()).toEqual(before);
expect(await saved()).toBe(0);
const first = await sell("sara", op, basket);
expect(first).toMatchObject({ id: op, total: 130, items: [{ product_type: "Cake", qty: 2, receipt_id: op, seller_name: "sara" }, { product_type: "Bread", total: 30 }] });
expect(await stock()).toEqual({ Bread: 14, Cake: 1, Roll: 30 });
// A repeat returns the same receipt, even after stock ran down. Nobody else can read it.
expect((await sell("sara", op, basket)).items.map((i) => i.id).sort()).toEqual(first.items.map((i) => i.id).sort());
await expect(sell("abel", op, basket)).rejects.toThrow(/Access denied/);
await expect(sell("sara", crypto.randomUUID(), [line("Roll", 1, 2.5, first.items[0].id)])).rejects.toThrow(/Invalid sale/);
expect(await stock()).toEqual({ Bread: 14, Cake: 1, Roll: 30 });
expect(await saved()).toBe(2);
// Reversing one line returns only that product.
await db.transaction(async (tx) => {
  await tx.exec(`set local role authenticated; set local bakery.user_id='${people.owner}'`);
  await tx.query("select reverse_sale($1)", [first.items[1].id]);
});
expect(await stock()).toEqual({ Bread: 20, Cake: 1, Roll: 30 });
console.log("PASS cart database rules");

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
const errors = [];
let message = "";
async function open(who, viewport, serviceWorkers = "block") {
  const page = await (await browser.newContext({ serviceWorkers, viewport })).newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => { message = d.message(); void d.accept(); });
  await page.goto(origin);
  await page.locator("[name=email]").fill(who + "@example.invalid");
  await page.locator("[name=password]").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(origin + "/dashboard");
  await page.goto(origin + "/cashier");
  return page;
}
try {
  const page = await open("sara", { width: 1280, height: 800 });
  const cart = page.getByRole("region", { name: "Cart" });
  const quantity = (name) => page.getByLabel("Qty " + name);
  const plus = (name) => page.getByRole("button", { name: name + " +1" });
  const sellButton = cart.getByRole("button", { name: "Sell" });
  await expect(cart.getByText("Use + on a product to add it")).toBeVisible();
  await expect(sellButton).toBeDisabled();
  await plus("Bread").click();
  await plus("Bread").click();
  await quantity("Roll").fill("10");
  await plus("Bread").click();
  await plus("Bread").click();
  await page.getByRole("button", { name: "Bread −1" }).click();
  await expect(quantity("Bread")).toHaveValue("3");
  await expect(cart.locator(".cart-total strong")).toHaveText("ETB 40");
  // Only one cake is left: + switches off, and typing more keeps the one.
  await plus("Cake").click();
  await expect(plus("Cake")).toBeDisabled();
  for (const typed of ["2", "15", "99999"]) {
    await quantity("Cake").fill(typed);
    await expect(quantity("Cake")).toHaveValue("1");
  }
  await expect(page.locator(".sale-card").getByText("Only 1 left")).toBeVisible();
  await quantity("Bread").click();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("2.5");
  await expect(quantity("Bread")).toHaveValue("20");
  await quantity("Bread").fill("-4");
  await expect(quantity("Bread")).toHaveValue("");
  await quantity("Bread").fill("3");
  await expect(page.getByText(/Only \d+ left/)).toHaveCount(0);
  // An empty box takes the product out again.
  await quantity("Cake").fill("");
  await expect(cart.locator("li")).toHaveCount(2);
  await quantity("Cake").fill("1");
  // The cart is still there after looking at another page.
  await page.locator('.rail nav a[href="/stock"]').click();
  await expect(page.locator(".page-bar h1")).toHaveText("Stock");
  await page.locator('.rail nav a[href="/cashier"]').click();
  await expect(cart.locator(".cart-total strong")).toHaveText("ETB 90");
  // Another till takes the last cake. Nothing at all is sold.
  await sell("abel", crypto.randomUUID(), [line("Cake", 1, 50)]);
  const count = await saved();
  await sellButton.click();
  await expect.poll(() => message).toMatch(/Cake: Insufficient stock/);
  expect(await saved()).toBe(count);
  expect(await stock()).toEqual({ Bread: 20, Cake: 0, Roll: 30 });
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(cart.getByText("0 left")).toBeVisible();
  await cart.getByRole("button", { name: "Remove Cake" }).click();
  await sellButton.dblclick();
  await expect(page.getByText("Receipt", { exact: true })).toBeVisible();
  const receipt = page.locator(".receipt-items");
  await expect(receipt).toContainText("Bread3 × ETB 5");
  await expect(receipt).toContainText("Roll10 × ETB 2.5");
  await expect(receipt.locator("strong")).toHaveText("ETB 40");
  expect(await stock()).toEqual({ Bread: 17, Cake: 0, Roll: 20 });
  expect(await saved()).toBe(count + 2);
  expect((await sql("select count(distinct receipt_id)::int as n from sales_records where product_type in ('Bread','Roll') and reversed_at is null")).n).toBe(1);
  await page.getByRole("button", { name: "Received" }).click();
  await expect(cart.getByText("Use + on a product to add it")).toBeVisible();

  // Phone, offline: the cart waits as one entry, then arrives as one sale.
  const phone = await open("abel", { width: 320, height: 640 }, "allow");
  const bar = phone.getByRole("region", { name: "Cart" });
  await phone.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await phone.reload();
  await expect(phone.locator(".sale-card").first()).toBeVisible();
  await expect(bar.getByRole("button", { name: /0 items/ })).toBeVisible();
  await phone.context().setOffline(true);
  for (const name of ["Bread", "Roll", "Roll"]) await phone.getByRole("button", { name: name + " +1" }).click();
  await expect(bar.getByRole("button", { name: /3 items/ })).toContainText("ETB 10");
  await bar.getByRole("button", { name: /3 items/ }).click();
  await expect(bar.getByText("2 × ETB 2.5")).toBeVisible();
  expect(await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  expect(await bar.locator(".cart-lines").evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
  const [barBox, dockBox] = await Promise.all([bar.boundingBox(), phone.locator(".dock").boundingBox()]);
  expect(Math.abs(barBox.y + barBox.height - dockBox.y)).toBeLessThanOrEqual(2);
  await bar.getByRole("button", { name: "Sell" }).click();
  await expect(phone.getByText("1 unconfirmed entry")).toBeVisible();
  await phone.getByText("1 unconfirmed entry").click();
  await expect(phone.getByText(/Sale Bread × 1, Roll × 2/)).toBeVisible();
  await expect(phone.locator(".sale-card").filter({ hasText: "Roll" })).toContainText("18 left");
  expect(await stock()).toEqual({ Bread: 17, Cake: 0, Roll: 20 });
  await phone.context().setOffline(false);
  await expect.poll(stock).toEqual({ Bread: 16, Cake: 0, Roll: 18 });
  await expect(phone.locator(".sync-note")).toHaveCount(0);

  expect(errors).toEqual([]);
  console.log("PASS cart, receipt, stock conflict and offline sale");
} finally {
  await browser.close();
  server.close();
  await db.close();
}
