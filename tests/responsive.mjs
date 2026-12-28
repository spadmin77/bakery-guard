import { chromium, expect } from "@playwright/test";
import { createApp } from "../server/app.mjs";
import { openDatabase } from "./database-helper.mjs";

import { tmpdir } from "node:os";
import { join } from "node:path";

let db = await openDatabase();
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
    if (path === "products") {
      await page
        .locator(".photo-editor input")
        .first()
        .setInputFiles("public/bread.jpg");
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
    for (const width of [1366, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 850 });
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator(".page-bar h1")).toBeVisible();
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
  expect(errors).toEqual([]);
} finally {
  await browser.close();
  await new Promise((ok) => server.close(ok));
  await db.close();
}
