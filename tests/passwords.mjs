import { chromium, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createApp } from "./service.mjs";
import { openDatabase } from "./database-helper.mjs";
const db = await openDatabase();
const query = async (q, ...params) => (await db.query(q, params)).rows[0];
await db.exec(
  readFileSync("supabase/migrations/20261230000100_password_setup.sql", "utf8"),
);
const owner = "owner@example.invalid",
  staff = "employee@example.invalid";
const ownerPassword = crypto.randomUUID();
await query(
  "insert into bakery_private.registrations(email,name,role) values($1,'Owner','Owner')",
  owner,
);
const { id: ownerId } = await query(
  "insert into auth.users(email,encrypted_password,email_confirmed_at) values($1,'fixture',now()) returning id",
  owner,
);
expect(
  await query("select id from profiles where id=$1", ownerId),
).toBeUndefined();
for (const role of ["anon", "authenticated"]) {
  await expect(
    db.transaction(async (tx) => {
      await tx.exec("set local role " + role);
      await tx.query("select bakery_private.activate_owner($1)", [ownerId]);
    }),
  ).rejects.toThrow(/permission denied/);
}
await expect(
  query("select bakery_private.activate_owner($1)", crypto.randomUUID()),
).rejects.toThrow(/reserved email/);
await query("select bakery_private.activate_owner($1)", ownerId);
await expect(
  query("select bakery_private.activate_owner($1)", ownerId),
).rejects.toThrow(/Owner already exists/);
await expect(
  query(
    "insert into auth.users(email,encrypted_password,email_confirmed_at) values($1,'fake',now())",
    "unknown@example.invalid",
  ),
).rejects.toThrow(/Invalid or expired/);
const server = createApp(db, ownerPassword).listen(5189, "127.0.0.1");
const origin = "http://127.0.0.1:5189";
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
try {
  const page = await browser.newPage({ serviceWorkers: "block" });
  page.setDefaultTimeout(8000);
  page.on("dialog", (d) => {
    console.log(d.message());
    void d.accept();
  });
  page.on("pageerror", (e) => console.error(e.message));
  const fill = (key, v) => page.locator("[name=" + key + "]").fill(v);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const initial = crypto.randomUUID(),
    changed = crypto.randomUUID();
  await page.goto(origin);
  await expect(page.locator("[name=code]")).toHaveCount(0);
  await fill("email", owner);
  await fill("password", ownerPassword);
  await click("Sign in");
  await page.waitForURL(origin + "/dashboard", { timeout: 10000 });
  await page.locator('.rail a[href="/staff"]').click();
  await page.getByRole("button", { name: "Add staff" }).click();
  await fill("email", staff);
  await fill("name", "New baker");
  await fill("password", initial);
  await click("Create account");
  await expect(page.getByText("New baker", { exact: true })).toBeVisible();
  await expect(page.getByText(/Password change required/)).toBeVisible();
  const { id } = await query("select id from auth.users where email=$1", staff);
  await query(
    "insert into product_menu(name,status,base_unit_price) values('Bread','Confirmed',5)",
  );
  const session = crypto.randomUUID();
  await query(
    "insert into auth.sessions(id,user_id) values ($1,$2)",
    session,
    id,
  );
  const checkLocked = async () => {
    await db.transaction(async (tx) => {
      await tx.exec("set local role authenticated");
      await tx.query(
        "select set_config('bakery.user_id',$1,true),set_config('bakery.session_id',$2,true)",
        [id, session],
      );
      expect((await tx.query("select * from product_menu")).rows).toHaveLength(
        0,
      );
      expect(
        (await tx.query("update profiles set avatar_url=null returning id"))
          .rows,
      ).toHaveLength(0);
      expect(
        (await tx.query("select business_clock() as result")).rows[0].result,
      ).toBeNull();
    });
  };
  await checkLocked();
  await expect(
    db.transaction(async (tx) => {
      await tx.exec("set local role authenticated");
      await tx.query("select set_config('bakery.user_id',$1,true)", [id]);
      await tx.query("select prepare_staff('fake@test','Fake','Baker')");
    }),
  ).rejects.toThrow(/Owner/);
  await page.evaluate(() => localStorage.clear());
  await page.goto(origin + "/login");
  async function login(pass) {
    await fill("email", staff);
    await fill("password", pass);
    await click("Sign in");
  }
  await login(initial);
  const gate = page.getByRole("heading", { name: "Change your password" });
  await expect(gate).toBeVisible();
  await page.goto(origin + "/production");
  await expect(gate).toBeVisible();
  await fill("password", changed);
  await fill("repeat", initial);
  await click("Save password");
  await expect(page.getByRole("alert")).toHaveText("Passwords do not match.");
  await fill("repeat", changed);
  await click("Save password");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  await checkLocked();
  await login(initial);
  await expect(page.getByRole("alert")).toBeVisible();
  await login(changed);
  await expect(page.locator(".page-bar h1")).toBeVisible();
  expect(
    (await query("select must_change_password from profiles where id=$1", id))
      .must_change_password,
  ).toBe(false);
  console.log(
    "Owner setup, staff creation, first login, session lockout and new password passed",
  );
} finally {
  await browser.close();
  server.close();
  await db.close();
}
