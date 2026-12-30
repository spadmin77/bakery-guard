import { chromium, expect } from "@playwright/test";
import { createApp } from "./service.mjs";
import { openDatabase } from "./database-helper.mjs";
import { setTimeout as delay } from "node:timers/promises";

const db = await openDatabase();
const password = crypto.randomUUID();
const email = "owner@example.invalid";
const server = createApp(db, password).listen(5189, "127.0.0.1");
const origin = "http://127.0.0.1:5189";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
try {
  const page = await browser.newPage({ serviceWorkers: "block" });
  const setup = await page.request.post(origin + "/fixture", {
    data: {
      action: "setup",
      value: { email, password, code: password, name: "Owner" },
    },
  });
  expect(setup.ok()).toBe(true);
  await db.exec(
    "insert into product_menu(name,base_unit_price,status,min_stock) values('Seed loaf',10,'Confirmed',5)",
  );
  let reads = 0;
  await page.route("**/rest/v1/product_menu?*", async (route) => {
    reads++;
    await delay(400);
    await route.continue();
  });
  await page.goto(origin);
  await page.locator("[name=email]").fill(email);
  await page.locator("[name=password]").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page
    .locator(".stock-row")
    .filter({ hasText: "Seed loaf" })
    .waitFor({ timeout: 10000 });
  const initial = reads;
  for (let i = 0; i < 3; i++) {
    const start = performance.now();
    await page.locator('.rail a[href="/products"]').click();
    await page
      .locator(".catalog-item")
      .filter({ hasText: "Seed loaf" })
      .waitFor({ timeout: 6000 });
    console.log("Products visible (ms)", Math.round(performance.now() - start));
    await page.locator('.rail a[href="/dashboard"]').click();
    await page
      .locator(".stock-row")
      .filter({ hasText: "Seed loaf" })
      .waitFor({ timeout: 6000 });
  }
  console.log(
    "Initial product reads",
    initial,
    "additional reads",
    reads - initial,
  );
  expect(initial).toBe(1);
  expect(reads).toBe(initial);
  await db.exec(
    "insert into product_menu(name,base_unit_price,status,min_stock) values('New loaf',10,'Confirmed',5)",
  );
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(
    page.locator(".stock-row").filter({ hasText: "New loaf" }),
  ).toBeVisible();
  expect(reads).toBe(initial + 1);
  console.log("Reconnect refreshed the shared catalog once");
} finally {
  await browser.close();
  server.close();
  await db.close();
}
