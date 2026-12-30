import { chromium, expect } from "@playwright/test";
import { createApp } from "./service.mjs";
import { openDatabase } from "./database-helper.mjs";

import { tmpdir } from "node:os";
import { join } from "node:path";

let db = await openDatabase();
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
    name: "Hana Bekele",
    email: "Owner@example.invalid",
    password,
    code,
  });
  const owner = await signIn("Owner");
  const id = (await sql("select id from profiles")).id;
  for (const name of [
    "Sourdough loaf",
    "Sesame rolls",
    "Whole wheat sandwich bread with sunflower seeds",
  ]) {
    await post(
      "insert",
      { ...product, name, min_stock: 12 },
      owner,
      "product_menu",
    );
    await post(
      "insert",
      { product_type: name, status: "Pending", qty: 32, submitted_by: id },
      owner,
      "production_batches",
    );
  }
  const page = await browser.newPage({ serviceWorkers: "block" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(origin);
  if (process.argv.length > 2) {
    for (const width of [1366, 390]) {
      await page.setViewportSize({ width, height: 850 });
      await page.locator("input[name=email]").waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: join(tmpdir(), "bg-login" + width + ".png"),
      });
    }
  }
  await page.locator("[name=email]").fill("Owner@example.invalid");
  await page.locator("[name=password]").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(origin + "/dashboard", { timeout: 12000 });
  const routes = process.argv.slice(2);
  for (const path of routes.length
    ? routes
    : [
        "dashboard",
        "products",
        "orders",
        "staff",
        "permissions",
        "settings",
        "financials",
        "targets",
        "inventory",
        "dailyhub",
        "waste",
        "expenses",
        "production",
        "cashier",
        "stock",
      ]) {
    await page.evaluate((path) => {
      history.pushState({}, "", "/" + path);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }, path);
    await page.waitForTimeout(550);
    if (path === "inventory") {
      await page.locator(".page-bar button.action").click();
      const form = page.locator("form:has(input[name=item_name])");
      await form.locator("[name=item_name]").fill("Flour");
      await form.locator("[name=price]").fill("32.50");
      await form.locator("[name=qty]").fill("10.5");
      await form.locator("button[type=submit]").click();
      await expect(page.getByText("Flour", { exact: true })).toBeVisible();
      await page.locator('button[aria-label*="Flour"]').click();
      await form.locator("[name=qty]").fill("12.5");
      await form.locator("button[type=submit]").click();
      await expect
        .poll(async () =>
          Number(
            (
              await sql(
                "select qty from store_inventory where item_name='Flour'",
              )
            ).qty,
          ),
        )
        .toBe(12.5);
    }
    if (path === "products") {
      const filters=page.locator(".product-filters button");
      await expect(filters).toHaveCount(8);
      await filters.last().click();
      await expect(filters.last()).toHaveAttribute("aria-pressed","true");
      await filters.first().click();
      await page
        .locator(".photo-editor input")
        .first()
        .setInputFiles("tests/bread.jpg");
      await expect(page.locator(".photo-editor img")).toHaveCount(1);
      await expect
        .poll(async () =>
          Number(
            (
              await sql(
                "select count(*) as n from product_menu where photo is not null",
              )
            ).n,
          ),
        )
        .toBe(1);
      await expect(page.locator(".remove-photo").first()).toBeVisible();
    }
    const widths = ["targets", "settings", "staff"].includes(path)
      ? [1600, 1366, 960, 959, 768, 390, 320]
      : [1366, 768, 390, 320];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 850 });
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator(".page-bar h1")).toBeVisible();
      if (path === "dashboard" && (width === 1366 || width === 390)) {
        const sizes = await page.evaluate(() => ({
          header: document.querySelector(".page-bar").offsetHeight,
          card: document.querySelector(".metrics .metric").offsetHeight,
          gap: getComputedStyle(document.querySelector(".metrics")).rowGap,
        }));
        console.log("Dashboard", width, sizes);
        expect(sizes.header).toBeLessThanOrEqual(56);
        expect(sizes.card).toBeLessThanOrEqual(92);
        expect(sizes.gap).toBe("8px");
      }
      await expect(page.locator(".rail nav a.active")).toHaveAttribute(
        "href",
        "/" + path,
      );
      await expect(page.locator(".dock .active")).toHaveCount(1);
      await expect(page.locator(".rail:visible, .dock:visible")).toHaveCount(1);
      if (path === "targets") {
        const product = page.locator("#target-product");
        await product.focus();
        await product.selectOption({ index: 1 });
        await expect(product).toBeFocused();
        await expect(
          page.locator(width >= 960 ? ".rail" : ".dock"),
        ).toBeVisible();
      }
      if (path === "staff" || path === "settings") {
        const action = page.getByRole("button", {
          name: path === "staff" ? "Add staff" : "Report Issue",
          exact: true,
        });
        await action.click();
        await expect(action).toHaveAttribute("aria-expanded", "true");
        await expect(
          page.locator(path === "staff" ? "[name=password]" : "textarea"),
        ).toBeVisible();
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          ),
        ).toBeLessThanOrEqual(1);
        await action.click();
        await expect(action).toHaveAttribute("aria-expanded", "false");
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      if (overflow > 1)
        errors.push(path + " " + width + " overflow " + overflow);
      if (routes.length && width !== 320)
        await page.screenshot({
          path: join(tmpdir(), "bg-" + path + width + ".png"),
        });
    }
    if (path === "settings" || path === "products" || path === "dashboard") {
      for (const code of ["am", "om", "en"]) {
        await page.locator(".page-bar button[aria-label=Language]").click();
        await expect(page.locator("html")).toHaveAttribute("lang", code);
        if (
          await page.evaluate(
            () => document.documentElement.scrollWidth > innerWidth + 1,
          )
        )
          errors.push(path + " overflow " + code);
      }
    }
    if (path === "settings") {
      await page.getByRole("button", { name: "Dark", exact: true }).click();
      await expect(page.locator("html")).toHaveClass(/dark/);
      await page.waitForTimeout(400);
      if (routes.length)
        await page.screenshot({ path: join(tmpdir(), "bg-dark.png") });
      await expect(page.locator(".account-name h2")).toHaveCSS(
        "color",
        "rgb(237, 245, 239)",
      );
      await page.getByRole("button", { name: "Light", exact: true }).click();
    }
    console.log(path, "checked");
  }
  if (!routes.length || routes.join(",") === "inventory,production") {
    await page.setViewportSize({ width: 1366, height: 900 });
    const rail = page.locator(".rail nav");
    await rail.locator('a[href="/production"]').click();
    const product = page
      .locator(".product-picker")
      .filter({ hasText: "Sesame rolls" });
    await product.click();
    await product.locator(".material-picker summary").click();
    await product.locator(".material-picker input").fill("2.25");
    await product.locator('input[inputmode="numeric"]').fill("24");
    await product.locator("button").filter({ hasText: "add_task" }).click();
    await expect
      .poll(async () =>
        Number(
          (
            await sql(
              "select count(*) as n from production_batches where materials<>'[]'::jsonb",
            )
          ).n,
        ),
      )
      .toBe(1);
    await rail.locator('a[href="/dashboard"]').click();
    const row = page.locator(".batch-row").filter({ hasText: "Flour" });
    await row.locator("button.action").click();
    await expect
      .poll(async () =>
        Number(
          (await sql("select qty from store_inventory where item_name='Flour'"))
            .qty,
        ),
      )
      .toBe(10.25);
    await rail.locator('a[href="/stock"]').click();
    await expect(
      page
        .locator(".glass")
        .filter({ hasText: "Sesame rolls" })
        .filter({ hasText: "24" })
        .first(),
    ).toBeVisible();
    console.log("Inventory to production, approval and finished stock passed");
  }
  expect(errors).toEqual([]);
} finally {
  await browser.close();
  await new Promise((ok) => server.close(ok));
  await db.close();
}
