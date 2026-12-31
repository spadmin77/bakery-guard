// The permission matrix, and the screens it switches, in a real browser.
import { chromium, expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import { createApp } from "./service.mjs";
import { openDatabase } from "./database-helper.mjs";

const db = await openDatabase();
const password = crypto.randomUUID();
const server = createApp(db, password).listen(5189, "127.0.0.1");
const origin = "http://127.0.0.1:5189";
const sql = async (q) => (await db.query(q)).rows[0];
for (const role of ["Owner", "Baker", "Salesperson"])
  await db.exec(`insert into bakery_private.registrations values('${role.toLowerCase()}@example.invalid','${role} name','${role}');
    insert into auth.users(email,email_confirmed_at) values('${role.toLowerCase()}@example.invalid',now())`);
const dir = new URL("../supabase/migrations/", import.meta.url);
for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort().slice(1))
  await db.exec(readFileSync(new URL(f, dir), "utf8"));
const id = async (role) => (await sql(`select id from profiles where role='${role}'`)).id;
const bakerId = await id("Baker"), ownerId = await id("Owner");
await db.exec(`insert into product_menu(name,base_unit_price,status) values('Bread',5,'Confirmed'),('Cake',50,'Confirmed'),('Roll',2,'Confirmed');
  insert into production_targets(product_type,target_qty) values('Roll',30),('Cake',4);
  insert into production_batches(product_type,qty,status,submitted_by) values('Bread',20,'Pending','${ownerId}'),('Cake',4,'Pending','${ownerId}');
  update production_batches set status='Confirmed' where product_type='Cake';`);

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
const errors = [];
async function open(role) {
  const page = await (await browser.newContext({ serviceWorkers: "block", viewport: { width: 1280, height: 900 } })).newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => void d.accept());
  await page.goto(origin);
  await page.locator("[name=email]").fill(role + "@example.invalid");
  await page.locator("[name=password]").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(origin + "/dashboard");
  return page;
}
try {
  const [owner, baker, sales] = await Promise.all(["Owner", "Baker", "Salesperson"].map(open));
  await owner.goto(origin + "/permissions");
  const cell = (name) => owner.getByRole("switch", { name, exact: true });
  async function set(name, on) {
    await expect(cell(name)).toBeChecked({ checked: !on });
    await cell(name).click();
    await expect(cell(name)).toBeChecked({ checked: on });
    await expect(cell(name)).toHaveAttribute("aria-busy", "false");
  }
  await expect(owner.getByRole("table")).toHaveCount(2);
  // 11 pages and 22 features for three roles; the owner column has no switches.
  await expect(owner.getByRole("switch")).toHaveCount(99);
  await expect(owner.locator("td.owner-column").filter({ hasText: "Yes" })).toHaveCount(33);

  // Every label is translated and fits a phone.
  for (const width of [1280, 768, 390, 320]) {
    await owner.setViewportSize({ width, height: 850 });
    const wide = await owner.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(wide, "page width at " + width).toBeLessThanOrEqual(0);
    const clipped = await owner.locator(".matrix").evaluateAll((all) => all.some((m) => m.scrollWidth > m.clientWidth + 1));
    expect(clipped, "table width at " + width).toBe(false);
  }
  await owner.setViewportSize({ width: 1280, height: 900 });

  // Features switched on reach a role that never had them, and work there.
  await expect(baker.locator(".batch-row")).toHaveCount(0);
  await expect(baker.getByRole("button", { name: /Lock day/ })).toHaveCount(0);
  await set("Baker · Approve or decline batches", true);
  await set("Baker · Lock the current day", true);
  await set("Baker · Add, rename or suspend bakers and salespeople", true);
  await baker.reload();
  await baker.locator(".batch-row").filter({ hasText: "Bread" }).getByRole("button", { name: "Approve" }).click();
  await expect.poll(async () => (await sql("select status from production_batches where product_type='Bread'")).status).toBe("Confirmed");
  await baker.goto(origin + "/staff");
  await expect(baker.getByText("Salesperson name")).toBeVisible();
  await expect(baker.getByText("Owner name")).toHaveCount(0);
  await expect(baker.getByRole("button", { name: "Suspend" })).toHaveCount(1);
  await baker.goto(origin + "/permissions");
  await expect(baker).toHaveURL(origin + "/dashboard");

  // Page off: the page closes and its features show it.
  await set("Salesperson · Checkout", false);
  await expect(cell("Salesperson · Sell at checkout")).toBeDisabled();
  await expect(cell("Salesperson · Sell at checkout")).toHaveText("Page off");
  await sales.goto(origin + "/cashier");
  await expect(sales).toHaveURL(origin + "/dashboard");
  await expect(sales.locator('a[href="/cashier"]')).toHaveCount(0);
  await set("Salesperson · Checkout", true);
  await set("Salesperson · See everyone’s sales", true);
  await set("Salesperson · Reverse direct sales", true);
  await sales.goto(origin + "/cashier");
  await sales.locator(".product-picker").filter({ hasText: "Bread" }).click();
  await sales.locator("input[type=number]").fill("3");
  await sales.getByRole("button", { name: /Sell/ }).last().click();
  await expect.poll(async () => (await sql("select qty from production_batches where product_type='Bread'")).qty).toBe(17);
  await sales.reload();
  await sales.getByRole("button", { name: "Delete this sale Bread" }).click();
  await expect.poll(async () => (await sql("select qty from production_batches where product_type='Bread'")).qty).toBe(20);

  // One person can differ from their role, and go back to it.
  await owner.getByRole("button", { name: "By person" }).click();
  await owner.getByLabel("Person", { exact: true }).selectOption(bakerId);
  await set("Baker name · Submit production batches", false);
  await expect(owner.getByText("Changed", { exact: true })).toHaveCount(1);
  await baker.goto(origin + "/production");
  await expect(baker.getByText("You can view this page but not submit batches.")).toBeVisible();
  await expect(baker.locator(".product-picker").first()).toBeDisabled();
  await owner.getByRole("button", { name: /Use role settings/ }).click();
  await expect(cell("Baker name · Submit production batches")).toBeChecked();
  await expect(owner.getByText("Changed", { exact: true })).toHaveCount(0);

  // Bake: unmet targets first, one tap fills what is missing.
  await baker.reload();
  const cards = baker.locator(".product-picker");
  await expect(cards.first()).toContainText("Roll");
  await expect(cards.first()).toContainText("Target 0/30");
  await cards.first().click();
  await baker.getByRole("button", { name: "Target: 30" }).click();
  await baker.getByRole("button", { name: "+10", exact: true }).click();
  await baker.getByRole("button", { name: "Quantity −1" }).or(baker.getByRole("button", { name: /−1$/ })).first().click();
  await expect(baker.locator("input[type=number]")).toHaveValue("39");
  await baker.locator("input[type=number]").press("Enter");
  await expect.poll(async () => (await sql("select qty from production_batches where product_type='Roll'"))?.qty).toBe(39);
  await expect(baker.locator(".list-row").filter({ hasText: "Roll" })).toContainText("Pending");
  await db.exec("update production_batches set status='Rejected' where product_type='Roll'");
  await baker.reload();
  await expect(baker.locator(".list-row").filter({ hasText: "Roll" })).toContainText("Rejected");
  for (const width of [1280, 390, 320]) {
    await baker.setViewportSize({ width, height: 850 });
    await cards.first().click();
    expect(await baker.evaluate(() => document.documentElement.scrollWidth - innerWidth), "Bake width at " + width).toBeLessThanOrEqual(0);
    await baker.getByRole("button", { name: "Cancel" }).click();
  }
  await baker.setViewportSize({ width: 1280, height: 900 });
  await baker.goto(origin + "/dashboard");
  await baker.getByRole("button", { name: /Lock day/ }).click();
  await expect(baker.getByText(/Shop closed/i).first()).toBeVisible();
  await expect(baker.getByRole("button", { name: /Unlock day/ })).toHaveCount(0);
  await baker.goto(origin + "/production");
  await expect(baker.getByText("This day is locked")).toBeVisible();
  expect(errors).toEqual([]);
  console.log("Permission matrix, role and personal switches, and the Bake page passed");
} finally {
  await browser.close();
  server.close();
  await db.close();
}
