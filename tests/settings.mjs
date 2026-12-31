// Settings sections, the notification switch and report export, in a real browser.
import { chromium, expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import { createApp } from "./service.mjs";
import { openDatabase } from "./database-helper.mjs";

const db = await openDatabase();
const password = crypto.randomUUID();
const server = createApp(db, password).listen(5189, "127.0.0.1");
const origin = "http://127.0.0.1:5189";
const sql = async (q) => (await db.query(q)).rows[0];
for (const role of ["Owner", "Manager", "Salesperson"])
  await db.exec(`insert into bakery_private.registrations values('${role.toLowerCase()}@example.invalid','${role} name','${role === "Manager" ? "Baker" : role}');
    insert into auth.users(email,email_confirmed_at) values('${role.toLowerCase()}@example.invalid',now())`);
const dir = new URL("../supabase/migrations/", import.meta.url);
for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort().slice(1))
  await db.exec(readFileSync(new URL(f, dir), "utf8"));
await db.exec("update profiles set role='Manager' where role='Baker'");
const id = async (role) => (await sql(`select id from profiles where role='${role}'`)).id;
const manager = await id("Manager"), seller = await id("Salesperson");
const today = (await sql("select bakery_private.today()::text as day")).day;
await db.exec(`insert into product_menu(name,base_unit_price,status) values('=Bread, "white"',5,'Confirmed'),('ዳቦ',10,'Confirmed');
  insert into production_batches(product_type,qty,status,submitted_by) values('=Bread, "white"',20,'Pending','${manager}'),('ዳቦ',9,'Pending','${manager}');
  update production_batches set status='Confirmed';`);
// History is loaded without the entry rules so that an older day can be included.
await db.exec(`set session_replication_role=replica;
  insert into sales_records(product_type,qty,unit_price,total,sale_type,seller_name,sold_by,date) values
    ('=Bread, "white"',3,5,15,'Retail','Salesperson name','${seller}','${today}'),('ዳቦ',2,10,20,'Retail','Salesperson name','${seller}','${today}'::date-3);
  insert into expenses(category,amount,description,logged_by,date) values('Utilities',12.5,'Power','${manager}','${today}');
  insert into petty_cash(type,amount,description,date) values('Out',2,'Tape','${today}'),('In',100,'Float','${today}');
  insert into waste_records(product_type,qty,category,reason,recorded_by,unit_price,date) values('ዳቦ',1,'Damaged','Dropped','${seller}',10,'${today}');
  set session_replication_role=origin;`);

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
const errors = [];
async function signIn(page, role) {
  await page.locator("[name=email]").fill(role + "@example.invalid");
  await page.locator("[name=password]").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(origin + "/dashboard");
}
async function open(role, permissions = []) {
  const context = await browser.newContext({ serviceWorkers: "block", acceptDownloads: true, viewport: { width: 1280, height: 900 } });
  await context.grantPermissions(permissions, { origin });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(origin);
  await signIn(page, role);
  return page;
}
// Pages load on demand. Wait for the new one, so a click cannot land on the page being left.
const titles = { financials: "Finances", settings: "Settings", dailyhub: "Team chat", stock: "Stock", dashboard: "Dashboard" };
const visit = async (page, path) => {
  await page.locator(`.rail nav a[href="/${path}"]`).click();
  await expect(page.locator(".page-bar h1")).toHaveText(titles[path]);
};
const bell = (page) => page.locator(".page-bar").getByRole("button", { name: "Notifications" });
const alertSwitch = (page) => page.getByRole("switch", { name: "Notifications on this device" });
let messages = 0;
// The test server has no live channel, so ask the app to refresh as it does on reconnecting.
const post = async (page) => {
  await db.exec(`begin; set local bakery.user_id='${manager}'; insert into hub_messages(message) values('Message ${++messages}'); commit;`);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
};

async function exporting() {
  const page = await open("Manager");
  const dialog = page.getByRole("dialog");
  const save = async () => {
    const [file] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Excel (CSV)" }).click()]);
    return { name: file.suggestedFilename(), text: readFileSync(await file.path(), "utf8") };
  };
  await page.getByRole("button", { name: "Export report" }).click();
  const day = await save();
  expect(day.name).toBe(`report-${today}-to-${today}.csv`);
  expect(day.text.startsWith("\uFEFF")).toBe(true);
  for (const line of ["Total Sales (ETB),15", "Expenses (ETB),14.5", "Net Profit (ETB),0.5", "Waste value (ETB),10"])
    expect(day.text.toLowerCase()).toContain(line.toLowerCase());
  expect(day.text).toContain(`"'=Bread, ""white"""`); // quoted, and not run as a formula
  expect(day.text).toContain("Salesperson name");
  expect(day.text).toContain("Tape");
  expect(day.text).not.toContain("Float");

  // A wider range adds the older sale; an empty one cannot be exported.
  const older = new Date(Date.parse(today) - 3 * 864e5).toISOString().slice(0, 10);
  await visit(page, "financials");
  await page.getByRole("button", { name: "Export report" }).click();
  await dialog.getByLabel("From").fill(older);
  const range = await save();
  expect(range.text.toLowerCase()).toContain("total sales (etb),35");
  expect(range.text).toContain(`${older},ዳቦ`);
  await page.getByRole("button", { name: "Export report" }).click();
  await dialog.getByLabel("From").fill("2020-01-01");
  await dialog.getByLabel("To", { exact: true }).fill("2020-01-02");
  await expect(dialog.getByRole("button", { name: "Excel (CSV)" })).toBeDisabled();
  await expect(dialog.getByRole("button", { name: /PDF/ })).toBeDisabled();
  await dialog.getByRole("button", { name: "Close" }).click();

  // Printing shows only the report, on white, then puts the page back.
  await page.evaluate(() => { document.documentElement.classList.add("dark"); window.print = () => (window.printed = document.title); });
  await page.getByRole("button", { name: "Export report" }).click();
  await dialog.getByRole("button", { name: /PDF/ }).click();
  expect(await page.evaluate(() => window.printed)).toContain(today);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".print-report")).toBeVisible();
  await expect(page.locator(".print-report")).toContainText("Salesperson name");
  await expect(page.locator(".rail")).toBeHidden();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await page.emulateMedia({ media: "screen" });
  await expect(page.locator(".print-report")).toBeHidden();
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  await expect(page.locator(".print-report")).toHaveCount(0);
}

async function settings() {
  const page = await open("Owner", ["notifications"]);
  await visit(page, "settings");
  for (const name of ["Account", "Display and language", "Notifications", "Team", "Business", "Help"])
    await expect(page.getByRole("region", { name, exact: true })).toBeVisible();
  await page.getByRole("button", { name: "አማርኛ" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "am");
  await page.getByRole("button", { name: "English" }).click();

  // On: a message raises an alert. Off: it does not, now or after switching back on.
  await expect(alertSwitch(page)).toBeChecked();
  await expect(bell(page)).toContainText("1"); // the waste recorded earlier
  await post(page);
  await expect(bell(page)).toContainText("2");
  await alertSwitch(page).click();
  await expect(alertSwitch(page)).not.toBeChecked();
  await expect(bell(page)).toHaveText("notifications_off");
  await page.reload();
  await expect(alertSwitch(page)).not.toBeChecked();
  await post(page);
  await visit(page, "dailyhub");
  await expect(page.getByText("Message 2")).toBeVisible();
  await expect(bell(page)).toHaveText("notifications_off");
  await visit(page, "settings");
  await alertSwitch(page).click();
  await expect(bell(page)).toHaveText("notifications");
  await post(page);
  await expect(bell(page)).toContainText("1");
  await bell(page).click();
  await expect(page.getByText("Manager name: Message 3")).toBeVisible();
  await expect(page.getByText("Manager name: Message 2")).toHaveCount(0);
  await page.keyboard.press("Escape");

  // The choice and the alerts belong to one person, also on a shared device.
  await page.reload();
  await alertSwitch(page).click();
  await page.getByRole("region", { name: "Account" }).getByRole("button", { name: "Logout" }).click();
  await signIn(page, "Salesperson");
  await visit(page, "settings");
  await expect(alertSwitch(page)).toBeChecked();
  await expect(page.getByRole("region", { name: "Team" })).toHaveCount(0);
  await expect(page.getByLabel("Business name")).toHaveCount(0);
  await visit(page, "dashboard");
  await expect(page.getByRole("button", { name: "Export report" })).toHaveCount(0);
}
async function calculator() {
  const page = await open("Salesperson");
  const panel = page.getByRole("dialog", { name: "Calculator" });
  const shown = panel.locator("output");
  const opener = page.locator(".page-bar").getByRole("button", { name: "Calculator" });
  await opener.click();
  for (const key of ["4", "5", "Multiply", "1", "2"]) await panel.getByRole("button", { name: key, exact: true }).click();
  await expect(shown).toHaveText("540");
  // It stays open with its entry while the person changes page.
  await visit(page, "stock");
  await expect(shown).toHaveText("540");
  await panel.getByRole("button", { name: "Equals" }).click();
  await page.keyboard.type("+1000/4");
  await expect(shown).toHaveText("790");
  await page.keyboard.press("Enter");
  await expect(panel.getByText("540+1,000÷4 =")).toBeVisible();
  await page.keyboard.type("5/0");
  await expect(shown).toHaveText("No answer");
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(opener).toBeFocused();
  // Typing elsewhere never reaches the calculator.
  await opener.click();
  await panel.getByRole("button", { name: "Clear" }).click();
  await visit(page, "dailyhub");
  await page.getByPlaceholder("Type a message...").fill("");
  await page.getByPlaceholder("Type a message...").pressSequentially("7+7");
  await expect(shown).toHaveText("0");
  await panel.getByRole("button", { name: "Close" }).click();
  // Small phone: the panel and the page title fit.
  await page.setViewportSize({ width: 320, height: 640 });
  await opener.click();
  const box = await panel.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  expect(box.y).toBeGreaterThanOrEqual(0);
}
try {
  await Promise.all([exporting(), settings(), calculator()]);
  expect(errors).toEqual([]);
  console.log("PASS settings, notification switch, report export and calculator");
} finally {
  await browser.close();
  server.close();
  await db.close();
}
