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
await db.exec(readFileSync("supabase/migrations/20270102000100_batch_permissions.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20270103000100_page_access.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20270104000100_business_and_reports.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20270105000100_limits_and_controls.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20270106000100_owner_reopens_day.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20270107000100_permissions.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20270108000100_cart_sales.sql", "utf8"));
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
  await page.getByLabel("Business name",{exact:true}).fill("Sunrise Bakery");
  await click("Save name");
  await expect(page.locator(".rail strong").first()).toHaveText("Sunrise Bakery");
  await page.locator('.rail a[href="/staff"]').click();
  await page.getByRole("button", { name: "Add staff" }).click();
  await fill("email", "employee@example.invalid");
  await fill("name", "Email baker");
  await fill("password", initial);
  await click("Create account");
  await expect(page.getByText("Email baker", { exact: true })).toBeVisible();
  await page.locator('select[name=role]').selectOption("Salesperson");
  await fill("email", "sales@example.invalid");
  await fill("name", "Sales clerk");
  await fill("password", initial);
  await click("Create account");
  await expect(page.getByText("Sales clerk", {exact:true})).toBeVisible();
  await page.getByLabel("Sign in with").selectOption("phone");
  await page.locator('select[name=role]').selectOption("Manager");
  await fill("phone", "0912 345 678");
  await fill("name", "New manager");
  await fill("password", initial);
  await click("Create account");
  await expect(page.getByText("New manager", { exact: true })).toBeVisible();
  await expect(page.getByText(/Password change required/)).toHaveCount(3);
  const admin = await browser.newPage({storageState: await page.context().storageState(), serviceWorkers:"block"});
  await admin.goto(origin + "/permissions");
  const people = async () => {
    await admin.getByRole("button", { name: "By person" }).click();
    return admin.getByLabel("Person", { exact: true });
  };
  async function setPage(name, label, enable) {
    const list = await people();
    await list.selectOption({ index: (await list.locator("option").allTextContents()).findIndex((o) => o.startsWith(name)) });
    const cell = admin.getByRole("switch", { name: name + " · " + label, exact: true });
    await expect(cell).toBeChecked({ checked: !enable });
    await cell.click();
    await expect(cell).toBeChecked({ checked: enable });
    await expect(cell).toHaveAttribute("aria-busy", "false");
  }
  // The role column switches every manager at once.
  const toggle = admin.getByRole("switch", { name: "Manager · Approve or decline batches" });
  const byRole = () => admin.getByRole("button", { name: "By role" }).click();
  await expect(toggle).toBeChecked();
  await setPage("Email baker","Expenses",true);
  await setPage("Sales clerk","Expenses",false);
  await setPage("Sales clerk","Stock",false);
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
  await expect(page.locator('a[href="/staff"],a[href="/permissions"]')).toHaveCount(0);
  await page.goto(origin + "/financials");
  await expect(page.locator(".metric").first()).toBeVisible();
  await expect(page.locator(".batch-buttons")).toHaveCount(0);
  await page.goto(origin + "/permissions");
  await expect(page).toHaveURL(origin + "/dashboard");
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
    // A manager cannot approve their own batch, so the owner reviews it.
    await tx.exec("savepoint own");
    await expect(tx.query("update production_batches set status='Confirmed' where product_type='Roll'")).rejects.toThrow(/row-level security/);
    await tx.exec("rollback to savepoint own");
    await tx.query("select set_config('bakery.user_id',$1,true)", [ownerId]);
    await tx.query("update production_batches set status='Confirmed' where product_type='Roll'");
    await tx.query("select set_config('bakery.user_id',$1,true)", [id]);
    expect((await tx.query("delete from production_batches where product_type='Roll' returning id")).rows).toHaveLength(0);
    await tx.query("select record_stock(gen_random_uuid(),'Roll',1,5,null,null,bakery_private.today())");
    expect((await tx.query("select * from sales_records")).rows).toHaveLength(1);
    await tx.query("insert into day_locks(locked_by) values(auth.uid())");
    expect((await tx.query("delete from day_locks returning id")).rows).toHaveLength(0);
    await tx.query("select set_config('bakery.user_id',$1,true)", [ownerId]);
    expect((await tx.query("delete from day_locks returning id")).rows).toHaveLength(1);
    await tx.query("select set_config('bakery.user_id',$1,true)", [id]);
    expect(
      (await tx.query("select * from product_menu")).rows.length,
    ).toBeGreaterThan(0);
    expect(
      (await tx.query("update business_branding set logo=null returning logo"))
        .rows,
    ).toHaveLength(0);
  });
  const managerState = await page.context().storageState();
  await asManager();
  expect((await asManager("select reserve_report() as receipt")).rows[0].receipt.name).toBe("New manager");
  await expect(asManager("select reserve_report()")).rejects.toThrow(/Wait a minute/);
  await expect(asManager("select set_page_access(auth.uid(),'staff',true)")).rejects.toThrow(/Owner/);
  await expect(asManager("update profiles set page_access='{}' where id=auth.uid()")).rejects.toThrow(/permission denied/);
  await expect(asManager("insert into petty_cash(type,amount) values('In',5)")).rejects.toThrow(/row-level security/);
  await expect(asManager("select reverse_sale(gen_random_uuid())")).rejects.toThrow(/Access denied/);
  await expect(asManager("select prepare_staff('test@example.invalid','Test','Manager')")).rejects.toThrow(/Owner/);
  await page.evaluate(() => localStorage.clear());
  await page.goto(origin + "/login");
  await fill("email", "employee@example.invalid");
  await fill("password", initial);
  await click("Sign in");
  await expect(gate).toBeVisible();
  async function finishSetup(email) {
    await fill("password", changed);
    await fill("repeat", changed);
    await click("Save password");
    await fill("email", email);
    await fill("password", changed);
    await click("Sign in");
    await page.waitForURL(origin + "/dashboard");
  }
  await finishSetup("employee@example.invalid");
  await page.goto(origin+"/expenses");
  const categories = page.locator("#expense-category");
  await expect(categories.locator("option")).toHaveCount(6);
  await categories.selectOption("transport");
  await page.locator("form input[type=number]").fill("12");
  await page.locator("form button[type=submit]").click();
  await page.locator("h4").filter({hasText:/transport/i}).click();
  await expect(page.locator(".receipt-logo")).toHaveCount(0);
  expect((await query("select category from expenses")).category).toBe("transport");
  await page.context().setOffline(true);
  await expect(page.locator(".sync-note")).toBeVisible();
  await categories.selectOption("utilities");
  await page.locator("form input[type=number]").fill("15");
  await page.locator("form button[type=submit]").click();
  await expect(page.getByText("1 unconfirmed entry")).toBeVisible();
  expect((await query("select count(*)::int as n from expenses")).n).toBe(1);
  await page.context().setOffline(false);
  await expect.poll(async()=>(await query("select count(*)::int as n from expenses")).n).toBe(2);
  await expect(page.locator(".sync-note")).toHaveCount(0);
  await page.goto(origin+"/waste");
  const form = page.locator("#waste-entry");
  await expect(form).toBeHidden();
  await click("Add waste");
  await expect(form).toBeVisible();
  await expect(page.locator("#waste-category option:checked")).toBeDisabled();
  await expect(page.locator("#waste-category option:enabled")).toHaveCount(4);
  await form.locator("select").first().selectOption({index:1});
  await form.locator("input[type=number]").fill("1");
  await page.locator("#waste-category").selectOption("Damaged");
  await form.locator("button[type=submit]").click();
  await expect(form).toBeHidden();
  expect((await query("select category from waste_records")).category).toBe("Damaged");
  await page.goto(origin + "/production");
  await page.getByText("Bread", {exact:true}).first().click();
  await page.locator('input[type=number]').fill("5");
  await page.getByRole("button", {name:/Submit batch/}).click();
  const bread = () => query("select status,qty from production_batches where product_type='Bread'");
  await expect.poll(bread).toMatchObject({status:"Pending",qty:5});
  await byRole();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(asManager("select set_batch_permission(auth.uid(),true)")).rejects.toThrow(/Owner/);
  await expect(asManager("update profiles set can_review_batches=true where id=auth.uid()")).rejects.toThrow(/permission denied/);
  for (const status of ["Confirmed","Rejected"]) {
    expect((await asManager("update production_batches set status='"+status+"' where product_type='Bread' returning id")).rows).toHaveLength(0);
  }
  const manager = await browser.newPage({storageState: managerState, serviceWorkers:"block"});
  await manager.goto(origin + "/dashboard");
  const row = manager.locator(".batch-row").filter({hasText:"Bread"});
  await expect(row).toBeVisible();
  await expect(row.locator("button")).toHaveCount(0);
  await page.evaluate(() => localStorage.clear());
  await page.goto(origin + "/login");
  await fill("email","sales@example.invalid");
  await fill("password",initial);
  await click("Sign in");
  await expect(gate).toBeVisible();
  await finishSetup("sales@example.invalid");
  const salesSession = await query("select s.id, s.user_id from auth.sessions s join auth.users u on u.id=s.user_id where u.email='sales@example.invalid' order by s.created_at desc limit 1");
  const asSales = (sql) => db.transaction(async (tx) => {
    await tx.exec("set local role authenticated");
    await tx.query("select set_config('bakery.user_id',$1,true),set_config('bakery.session_id',$2,true)",[salesSession.user_id,salesSession.id]);
    return tx.query(sql);
  });
  expect((await asSales("select bakery_private.staff_role() as role")).rows[0].role).toBe("Salesperson");
  expect((await asSales("select id from production_batches where product_type='Bread'")).rows).toHaveLength(0);
  expect((await asSales("update production_batches set status='Confirmed' where product_type='Bread' returning id")).rows).toHaveLength(0);
  const sellBread = (units) => asSales("select record_stock(gen_random_uuid(),'Bread',"+units+",5,null,null,bakery_private.today())");
  await expect(sellBread(1)).rejects.toThrow(/no rows|insufficient stock/i);
  await expect(asSales("insert into expenses(category,amount,logged_by) values('transport',5,auth.uid())")).rejects.toThrow(/row-level security/);
  for (const route of ["expenses","sales/expenses","stock","sales/stock"]) {
    await page.goto(origin+"/"+route);
    await expect(page).toHaveURL(origin+"/dashboard");
  }
  await expect(page.locator('a[href="/stock"],a[href="/expenses"]')).toHaveCount(0);
  await setPage("Sales clerk","Stock",true);
  await page.reload();
  console.log("Page grants and revocation, expense dropdown without receipt and waste form passed");
  const loaf = page.getByText("Bread",{exact:true});
  for (const path of ["/stock","/cashier"]) {
    await page.goto(origin + path);
    await expect(page.getByText("Roll",{exact:true}).first()).toBeVisible();
    await expect(loaf).toHaveCount(0);
  }
  await byRole();
  await toggle.click();
  await expect(toggle).toBeChecked();
  await asManager("insert into production_batches(product_type,qty,status,submitted_by) values('Roll',4,'Pending',auth.uid())");
  await manager.reload();
  manager.on("dialog", (d) => void d.accept());
  const ownRow = manager.locator(".batch-row").filter({hasText:"Roll"});
  await expect(ownRow.getByText("Someone else must approve your batch")).toBeVisible();
  await expect(ownRow.locator("button.action")).toHaveCount(0);
  await ownRow.getByRole("button",{name:"Decline",exact:true}).click();
  await expect(ownRow).toHaveCount(0);
  const dayButton = (p, name) => p.getByRole("button",{name});
  await dayButton(manager, /Lock day/).click();
  await expect(manager.getByText(/Shop closed/i).first()).toBeVisible();
  await expect.poll(async () => (await query("select count(*)::int as n from day_locks")).n).toBe(1);
  await expect(dayButton(manager, /ock day/)).toHaveCount(0);
  await manager.goto(origin + "/products");
  const rollCard = manager.locator(".catalog-item").filter({hasText:"Roll"});
  await rollCard.getByRole("button",{name:/edit/i}).first().click();
  await expect(manager.locator("#products-editPrice")).toBeDisabled();
  await admin.goto(origin + "/dashboard");
  await dayButton(admin, /Unlock day/).click();
  await expect.poll(async () => (await query("select count(*)::int as n from day_locks")).n).toBe(0);
  await admin.goto(origin + "/permissions");
  await manager.reload();
  await rollCard.getByRole("button",{name:/edit/i}).first().click();
  await expect(manager.locator("#products-editPrice")).toBeEnabled();
  await manager.goto(origin + "/dashboard");
  await row.locator("button.action").click();
  await expect.poll(bread).toMatchObject({status:"Confirmed",qty:5});
  await page.reload();
  await page.getByLabel("Qty Bread").fill("2");
  await page.getByRole("button",{name:/Sell/i}).last().click();
  await expect(page.getByText("Receipt",{exact:true})).toBeVisible();
  await expect.poll(bread).toMatchObject({qty:3});
  await asManager("insert into production_batches(product_type,qty,status,submitted_by) values('Bread',7,'Pending',auth.uid())");
  await expect(sellBread(4)).rejects.toThrow(/insufficient stock/i);
  expect((await asSales("select qty from production_batches where product_type='Bread'")).rows).toEqual([{qty:3}]);
  await asManager("update production_batches set status='Rejected' where product_type='Bread' and status='Pending'");
  expect((await asSales("select qty from production_batches where product_type='Bread'")).rows).toEqual([{qty:3}]);
  await manager.goto(origin+"/cashier");
  await expect(manager.getByText("Sold by: Sales clerk",{exact:true})).toBeVisible();
  const till=await browser.newPage({storageState:await page.context().storageState(),serviceWorkers:"allow"});
  till.setDefaultTimeout(15000);
  await till.goto(origin+"/cashier");
  const item=till.getByText("Bread",{exact:true}).first();
  await expect(item).toBeVisible();
  await till.evaluate(()=>Promise.race([navigator.serviceWorker.ready.then(()=>true),new Promise((_,reject)=>setTimeout(()=>reject(Error("Service worker not ready")),15000))]));
  await till.reload();
  await expect(item).toBeVisible();
  await till.context().setOffline(true);
  await expect(till.getByText("Offline",{exact:true})).toBeVisible();
  async function sellOffline(){
    await till.getByLabel("Qty Bread").fill("1");
    await till.getByRole("button",{name:/Sell/i}).last().click();
    await expect(till.getByText("1 unconfirmed entry")).toBeVisible();
    await expect(till.locator(".receipt-logo")).toHaveCount(0);
  }
  await sellOffline();
  await till.reload();
  await expect(till.getByText("1 unconfirmed entry")).toBeVisible();
  await expect(item).toBeVisible();
  const balance=async()=>Number((await query("select qty from production_batches where product_type='Bread' and status='Confirmed'")).qty);
  expect(await balance()).toBe(3);
  await till.context().setOffline(false);
  await expect.poll(balance).toBe(2);
  await expect(till.locator(".sync-note")).toHaveCount(0);
  await till.context().setOffline(true);
  await sellOffline();
  await sellBread(2);
  await till.context().setOffline(false);
  await expect(till.getByText("Review required",{exact:true})).toBeVisible();
  expect(await balance()).toBe(0);
  await till.close();
  console.log("Named seller, offline reload, reconnect and stock conflict passed");
  console.log("Baker submission, owner switch, manager approval and salesperson checkout passed");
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
