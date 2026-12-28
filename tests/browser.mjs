import { chromium, expect } from "@playwright/test";
import { createApp } from "../server/app.mjs";
import { openDatabase } from "./database-helper.mjs";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const dir = mkdtempSync(join(tmpdir(), "bakery-test-"));
let db = await openDatabase(dir);
const sql = async (q) => (await db.query(q)).rows[0];
const code = crypto.randomUUID();
const server = createApp(db, code).listen(0, "127.0.0.1");
await new Promise((ok) => server.once("listening", ok));
const origin = "http://127.0.0.1:" + server.address().port;
const password = crypto.randomUUID();
const product = { name: "Bread", base_unit_price: 5, status: "Confirmed" };
async function post(action, value, token, table) {
  return fetch(origin + "/api/guard", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: "Bearer " + token,
    },
    body: JSON.stringify({ action, value, table }),
  });
}
async function signIn(role) {
  const r = await post("login", { email: role + "@example.invalid", password });
  expect(r.status).toBe(200);
  return (await r.json()).token;
}
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
try {
  const setup = await browser.newPage();
  await setup.goto(origin);
  await setup.locator("[name=code]").fill(code);
  await setup.locator("[name=name]").fill("Owner");
  await setup.locator("[name=email]").fill("Owner@example.invalid");
  await setup.locator("[name=password]").fill(password);
  await setup.getByRole("button", { name: "Create owner" }).click();
  await expect(setup).toHaveURL(origin + "/dashboard");
  await setup.close();
  await expect.poll(async () => await setupCount()).toBe(1);
  async function setupCount() {
    return (await sql("select count(*)::int as n from profiles")).n;
  }
  expect(
    (
      await post("setup", {
        code,
        name: "second",
        email: "other@example.invalid",
        password,
      })
    ).status,
  ).toBe(403);
  expect(
    (await post("login", { email: "Owner@example.invalid", password: "wrong" }))
      .status,
  ).toBe(401);
  const owner = await signIn("Owner");
  for (const role of ["Baker", "Salesperson"]) {
    const result = await post(
      "account",
      { name: role, email: role + "@example.invalid", role, password },
      owner,
    );
    expect(result.status).toBe(200);
  }
  expect((await post("insert", product, owner, "product_menu")).status).toBe(
    200,
  );
  expect((await post("list", null, null, "profiles")).status).toBe(401);
  expect(
    (
      await post(
        "insert",
        { ...product, name: "Blocked" },
        await signIn("Salesperson"),
        "product_menu",
      )
    ).status,
  ).toBe(403);
  for (const role of ["Baker", "Owner", "Salesperson"]) {
    const context = await browser.newContext({
      serviceWorkers: "block",
      viewport:
        role === "Owner"
          ? { width: 1360, height: 900 }
          : { width: 390, height: 844 },
    });
    const errors = [];
    await context.route("**/*", (route) => {
      if (new URL(route.request().url()).origin === origin)
        return route.continue();
      errors.push("Unexpected external request");
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url() + r.status());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    try {
      await page.goto(origin + "/staff");
      await expect(page).toHaveURL(origin + "/login");
      await page.locator("[name=email]").fill(role + "@example.invalid");
      await page.locator("[name=password]").fill(password);
      await page.getByRole("button", { name: "Sign in" }).click();
      await expect(page).toHaveURL(origin + "/dashboard");
      await page.waitForTimeout(2300);
      const go = async (path) =>
        page.evaluate((target) => {
          window.history.pushState({}, "", target);
          window.dispatchEvent(new PopStateEvent("popstate"));
        }, path);
      await go("/staff");
      if (role === "Owner") {
        await expect(
          page.getByText("Baker", { exact: true }).last(),
        ).toBeVisible();
        await go("/dashboard");
        await page
          .getByRole("button", { name: /approve/i })
          .first()
          .click();
        await expect
          .poll(
            async () =>
              (await sql("select status from production_batches"))?.status,
          )
          .toBe("Confirmed");
      } else await expect(page).toHaveURL(origin + "/dashboard");
      if (role === "Baker") {
        await go("/production");
        await page.getByText(product.name, { exact: true }).first().click();
        await page.locator("input[type=number]").fill("5");
        await page.getByRole("button", { name: /add_task/i }).click();
        await expect
          .poll(
            async () => (await sql("select qty from production_batches"))?.qty,
          )
          .toBe(5);
      }
      if (role === "Salesperson") {
        await page.getByText("point_of_sale", { exact: true }).last().click();
        await page.getByText(product.name, { exact: true }).first().click();
        await page.locator("input[type=number]").fill("2");
        await page.getByRole("button", { name: /Sell/i }).last().click();
        await expect(page.getByText("Receipt", { exact: true })).toBeVisible();
        expect(
          Number((await sql("select total from sales_records")).total),
        ).toBe(10);
        expect((await sql("select qty from production_batches")).qty).toBe(3);
      }
      await page.reload();
      await expect(page).toHaveURL(origin + "/login");
      expect(errors).toEqual([]);
      console.log(role, "passed");
    } catch (e) {
      console.log(
        role,
        errors,
        (await page.locator("body").innerText()).slice(0, 320),
      );
      throw e;
    }
    await context.close();
  }
  const sale = await signIn("Salesperson");
  const args = {
    product: "Bread",
    units: 3,
    expected_price: 5,
    business_day: (await sql("select bakery_private.today()::text as d")).d,
  };
  const attempts = await Promise.all(
    [1, 2].map(() =>
      post("call", { ...args, op: crypto.randomUUID() }, sale, "record_stock"),
    ),
  );
  expect(attempts.map((r) => r.status).sort()).toEqual([200, 400]);
  expect((await sql("select qty from production_batches")).qty).toBe(0);
  console.log("Last-stock race passed");
  const order = await post(
    "insert",
    {
      customer_name: "Local",
      product_type: "Bread",
      qty: 3,
      unit_price: 5,
      total_price: 15,
      advance_payment: 4,
      remaining_balance: 11,
      delivery_date: args.business_day,
      status: "Received",
      created_by: (
        await sql("select id from profiles where role='Salesperson'")
      ).id,
    },
    sale,
    "booked_orders",
  );
  expect(order.status).toBe(200);
  const order_key = (await order.json()).id;
  const baker = await signIn("Baker");
  for (const previous of ["Received", "In Progress", "Ready", "Ready"]) {
    const r = await post(
      "call",
      { order_key, previous, business_day: args.business_day },
      previous === "Ready" ? sale : baker,
      "advance_order",
    );
    expect(r.status).toBe(200);
  }
  expect(
    Number(
      (await sql("select remaining_balance from booked_orders"))
        .remaining_balance,
    ),
  ).toBe(0);
  const member = (await sql("select id from profiles where role='Baker'")).id;
  expect(
    (
      await post(
        "call",
        { member, display_name: "Baker", enabled: false },
        owner,
        "manage_staff",
      )
    ).status,
  ).toBe(200);
  expect((await post("revision", null, baker)).status).toBe(401);
  expect((await post("logout", null, sale)).status).toBe(200);
  expect((await post("list", null, sale, "sales_records")).status).toBe(401);
  console.log("Order, suspension and logout passed");
} finally {
  await browser.close();
  await new Promise((ok) => server.close(ok));
  await db.close();
}
db = await openDatabase(dir);
expect((await sql("select count(*)::int as n from sales_records")).n).toBe(3);
await db.close();
rmSync(dir, { recursive: true });
console.log("Reopen passed");
