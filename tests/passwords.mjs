import { chromium, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createApp } from "./service.mjs";
import { openDatabase } from "./database-helper.mjs";
const db = await openDatabase();
const query = async (q, ...params) => (await db.query(q, params)).rows[0];
await db.exec(
  readFileSync("supabase/migrations/20261230000100_password_setup.sql", "utf8"),
);
await db.exec(
  readFileSync(
    "supabase/migrations/20261231000100_business_branding.sql",
    "utf8",
  ),
);
await db.exec(readFileSync("supabase/migrations/20270101000100_manager.sql", "utf8"));
const owner = "owner@example.invalid",
  staff = "251912345678@phone.invalid";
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
  const initial = "Test42",
    changed = "Next53";
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(origin);
  await expect(page.locator("[name=code]")).toHaveCount(0);
  await expect(page.locator("html")).toHaveClass(/light/);
  await expect(page.locator(".login-box img")).toHaveCount(1);
  await fill("email", owner);
  await fill("password", ownerPassword);
  await click("Sign in");
  await page.waitForURL(origin + "/dashboard", { timeout: 10000 });
  await page.locator('.rail nav a[href="/settings"]').click();
  await page
    .getByLabel("Business logo", { exact: true })
    .setInputFiles("tests/bread.jpg");
  await expect(page.getByText("Logo updated.")).toBeVisible();
  await expect(page.locator("link[rel=manifest]")).toHaveAttribute(
    "href",
    /^blob:/,
  );
  await expect(page.locator("link[rel=icon]")).toHaveAttribute(
    "href",
    /^data:image\/png/,
  );
  await expect(page.locator(".rail .business-logo")).toHaveAttribute(
    "src",
    /^data:image\/png/,
  );
  await page.locator('.rail a[href="/staff"]').click();
  await page.getByRole("button", { name: "Add staff" }).click();
  await fill("email", "employee@example.invalid");
  await fill("name", "Email baker");
  await fill("password", initial);
  await click("Create account");
  await expect(page.getByText("Email baker", { exact: true })).toBeVisible();
  await page.getByLabel("Sign in with").selectOption("phone");
  await page.locator('select[name=role]').selectOption("Manager");
  await fill("phone", "0912 345 678");
  await fill("name", "New manager");
  await fill("password", initial);
  await click("Create account");
  await expect(page.getByText("New manager", { exact: true })).toBeVisible();
  await expect(page.getByText(/Password change required/)).toHaveCount(2);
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
  await expect(page.locator(".login-form .business-logo")).toHaveAttribute(
    "src",
    /^data:image\/png/,
  );
  async function login(pass) {
    await fill("email", "+251 912 345 678");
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
  await expect(page.locator('a[href="/financials"]').first()).toBeAttached();
  await expect(page.locator('a[href="/staff"]')).toHaveCount(0);
  await page.goto(origin + "/financials");
  await expect(page.locator(".metric").first()).toBeVisible();
  await expect(page.locator(".batch-buttons")).toHaveCount(0);
  await page.goto(origin + "/staff");
  await expect(page).toHaveURL(origin + "/dashboard");
  const latest = await query(
    "select id from auth.sessions where user_id=$1 order by created_at desc limit 1",
    id,
  );
  const asManager = (sql) => db.transaction(async (tx) => {
    await tx.exec("set local role authenticated");
    await tx.query(
      "select set_config('bakery.user_id',$1,true),set_config('bakery.session_id',$2,true)",
      [id, latest.id],
    );
    if (sql) return tx.query(sql);
    expect((await tx.query("select bakery_private.staff_role() as role")).rows[0].role).toBe("Manager");
    await tx.query("insert into product_menu(name,status,base_unit_price) values('Roll','Confirmed',5)");
    await tx.query("insert into production_batches(product_type,qty,status,submitted_by) values('Roll',3,'Pending',auth.uid())");
    await tx.query("update production_batches set status='Confirmed' where product_type='Roll'");
    expect((await tx.query("delete from production_batches where product_type='Roll' returning id")).rows).toHaveLength(0);
    await tx.query("select record_stock(gen_random_uuid(),'Roll',1,5,null,null,bakery_private.today())");
    expect((await tx.query("select * from sales_records")).rows).toHaveLength(1);
    await tx.query("insert into day_locks(locked_by) values(auth.uid())");
    expect((await tx.query("delete from day_locks returning id")).rows).toHaveLength(1);
    expect(
      (await tx.query("select * from product_menu")).rows.length,
    ).toBeGreaterThan(0);
    expect(
      (await tx.query("update business_branding set logo=null returning logo"))
        .rows,
    ).toHaveLength(0);
  });
  await asManager();
  await expect(asManager("insert into petty_cash(type,amount) values('In',5)")).rejects.toThrow(/row-level security/);
  await expect(asManager("select reverse_sale(gen_random_uuid())")).rejects.toThrow(/Access denied/);
  await expect(asManager("select prepare_staff('test@example.invalid','Test','Manager')")).rejects.toThrow(/Owner/);
  await page.evaluate(() => localStorage.clear());
  await page.goto(origin + "/login");
  await fill("email", "employee@example.invalid");
  await fill("password", initial);
  await click("Sign in");
  await expect(gate).toBeVisible();
  console.log(
    "Manager permissions, light default, owner logo, public visibility, staff phone and six-character passwords passed",
  );
  console.log(
    "Owner setup, staff creation, first login, session lockout and new password passed",
  );
} finally {
  await browser.close();
  server.close();
  await db.close();
}
