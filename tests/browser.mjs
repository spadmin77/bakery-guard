import { chromium, expect } from "@playwright/test";
import { createApp } from "./service.mjs";
import { openDatabase } from "./database-helper.mjs";
const db = await openDatabase();
const sql = async (q) => (await db.query(q)).rows[0];
const code = crypto.randomUUID();
const server = createApp(db, code).listen(5189, "127.0.0.1");
await new Promise((ok) => server.once("listening", ok));
const origin = "http://127.0.0.1:" + server.address().port;
const password = code;
const product = { name: "Bread", base_unit_price: 5, status: "Confirmed" };
async function post(action, value, token, table) {
  return fetch(origin + "/fixture", {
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
  await post("setup", {
    name: "Owner",
    email: "Owner@example.invalid",
    password,
  });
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
        await page.getByRole("button", { name: /Submit batch/ }).click();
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
      if (role === "Baker") {
        // Refresh around a submission: never lose the entry, never save it twice.
        const batches = async () =>
          (await sql("select count(*)::int as n from production_batches")).n;
        const isInsert = (request) =>
          request.method() === "POST" &&
          request.url().includes("/rest/v1/production_batches");
        const quantity = page.locator("input[type=number]");
        const add = page.getByRole("button", { name: /Submit batch/ });
        // One permanent route: removing it could race with requests in progress.
        let onInsert;
        await page.route("**/rest/v1/production_batches*", (r) =>
          onInsert && isInsert(r.request()) ? onInsert(r) : r.fallback(),
        );
        const intercept = async (handler) => {
          const handled = new Promise((resolve, reject) => {
            onInsert = (r) => {
              onInsert = undefined;
              return handler(r).then(resolve, reject);
            };
          });
          await page.getByText(product.name, { exact: true }).first().click();
          await quantity.fill("6");
          await add.click();
          await handled;
        };
        const listed = page.getByText("Recent submissions");
        // Saved, but the reply never arrives.
        await intercept((r) => r.fetch());
        expect(await batches()).toBe(2);
        await page.reload();
        await expect(listed).toBeVisible();
        await page.waitForTimeout(600);
        await expect(quantity).toHaveCount(0);
        // Never reached the server: the entry is still there to send.
        await intercept(async () => {});
        await page.reload();
        await expect(quantity).toHaveValue("6");
        expect(await batches()).toBe(2);
        await add.click();
        await expect.poll(batches).toBe(3);
        await expect(quantity).toHaveCount(0);
        // Saved with the reply lost, then sent again without a refresh.
        await intercept(async (r) => {
          await r.fetch();
          await r.fulfill({ status: 503, json: { message: "Try again" } });
        });
        await expect(add).toBeEnabled();
        expect(await batches()).toBe(4);
        await add.click();
        await expect(quantity).toHaveCount(0);
        expect(await batches()).toBe(4);
        await db.exec("reset role");
        await sql("delete from production_batches where qty=6");
        // The 503 above, then the database refusing the second copy.
        expect(errors.map((e) => e.slice(-3))).toEqual(["503", "400"]);
        errors.length = 0;
      }
      const pathBeforeRefresh = page.url();
      await page.reload();
      await expect(page.locator(".rail nav .active")).toHaveCount(1);
      await expect(page).toHaveURL(pathBeforeRefresh);
      if (await page.locator(".dock").isVisible()) {
        await page.locator(".dock button[aria-haspopup]").click();
        await page.locator(".menu-sheet .signout").click();
      } else await page.locator(".rail .signout").click();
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
