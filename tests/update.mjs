// A new release must reach an open app through the notice, never silently or not at all.
import { chromium, expect } from "@playwright/test";
import express from "express";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const read = (f) => readFileSync(resolve("dist-test", f), "utf8");
let release = 1;
const app = express();
const html = () => read("index.html").replace("<head>", `<head><meta name="release" content="${release}">`);
const worker = () => read("sw.js").replace(/(index\.html",\s*revision:\s*")[^"]+/, "$1release" + release);
if (worker() === read("sw.js")) throw Error("index.html not found in sw.js");
app.get("/sw.js", (_q, r) => r.type("js").send(worker()));
app.get(["/", "/index.html", "/login"], (_q, r) => r.type("html").send(html()));
app.use(express.static(resolve("dist-test"), { index: false }));
const server = app.listen(5189, "127.0.0.1");
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  const shown = () => page.locator("meta[name=release]").getAttribute("content");
  const button = page.getByRole("button", { name: "Update now" });
  await page.goto("http://127.0.0.1:5189/login");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await expect(page.locator("[name=email]")).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(button).toHaveCount(0);
  release = 2;
  await page.reload();
  await expect(button).toBeVisible();
  expect(await shown()).toBe("1");
  await button.click();
  await expect.poll(() => shown().catch(() => null)).toBe("2");
  await expect(page.locator("[name=email]")).toBeVisible();
  await expect(button).toHaveCount(0);
  console.log("PASS a new release is offered and applied");
} finally {
  await browser.close();
  server.close();
}
