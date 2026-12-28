import express from "express";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { resolve } from "node:path";
import { check, operation } from "./operations.mjs";
const hash = promisify(scrypt);
const derive = (password, salt) =>
  hash(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });
const token = () => randomBytes(32).toString("hex");
const profile =
  "select id,name,role,avatar_url from profiles where active and id=$1";
async function newAccount(tx, input, role) {
  const name = String(input.name || "").trim();
  const email = String(input.email || "")
    .trim()
    .toLowerCase();
  check(["Owner", "Baker", "Salesperson"].includes(role));
  check(
    name.length > 0 &&
      name.length <= 100 &&
      email.length <= 254 &&
      /^[^@\s]+@[^@\s]+$/.test(email),
    "Enter a name and valid email",
  );
  check(
    typeof input.password === "string" &&
      input.password.length >= 12 &&
      input.password.length <= 256,
    "Use 12 to 256 characters",
  );
  const salt = token();
  const digest = await derive(input.password, salt);
  const {
    rows: [{ id }],
  } = await tx.query(
    "insert into auth.users(email,salt,password_hash) values($1,$2,$3) returning id",
    [email, salt, digest.toString("hex")],
  );
  await tx.query("insert into profiles(id,name,role) values($1,$2,$3)", [
    id,
    name,
    role,
  ]);
  return { id };
}
const digestKey = (key) => createHash("sha256").update(key).digest("hex");
export function createApp(db, setupCode, hosted = false) {
  const app = express();
  const portable = typeof hosted === "string";
  if (portable && process.env.TRUST_PROXY_HOPS) {
    const hops = Number(process.env.TRUST_PROXY_HOPS);
    if (!Number.isInteger(hops) || hops < 0)
      throw Error("Invalid TRUST_PROXY_HOPS");
    app.set("trust proxy", hops);
  }
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    if (
      (!hosted && req.headers.host !== "127.0.0.1:" + req.socket.localPort) ||
      (req.headers.origin &&
        req.headers.origin !==
          (portable
            ? hosted
            : (hosted ? "https://" : "http://") + req.headers.host))
    )
      return res.sendStatus(403);
    res.set("X-Content-Type-Options", "nosniff");
    res.set(
      "Content-Security-Policy",
      "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
    );
    next();
  });
  app.use(
    "/api/guard",
    (_req, res, next) => {
      res.set("Cache-Control", "no-store");
      next();
    },
    express.json({ limit: "512kb" }),
  );
  app.get("/api/guard", async (_req, res) =>
    res.json({
      required: !(await db.query("select 1 from profiles limit 1")).rows.length,
    }),
  );
  app.post("/api/guard", async (req, res) => {
    check(req.is("application/json") && req.body);
    const { action, value } = req.body;
    if (action === "login" || action === "setup") {
      const address = portable
        ? req.ip
        : hosted
          ? req.headers["x-vercel-forwarded-for"]?.split(",")[0].trim()
          : req.socket.remoteAddress;
      const bucket = digestKey(address || "unknown");
      const count = await db.transaction(async (tx) => {
        await tx.query(
          "delete from bakery_private.throttle where until_at<=now()",
        );
        await tx.query(
          "delete from bakery_private.sessions where expires<=now()",
        );
        return (
          await tx.query(
            "insert into bakery_private.throttle as t values($1,now()+interval '1 minute',1) on conflict(bucket) do update set hits=t.hits+1 returning hits",
            [bucket],
          )
        ).rows[0].hits;
      });
      check(count <= 15, "Too many attempts. Wait a minute.", 429);
      if (action === "setup") {
        check(
          setupCode && value.code === setupCode,
          "Check the setup code in the server terminal",
          403,
        );
        await db.transaction(async (tx) => {
          await tx.query("select pg_advisory_xact_lock(791236)");
          check(
            !(await tx.query("select 1 from profiles limit 1")).rows.length,
            "Already configured",
            409,
          );
          await newAccount(tx, value, "Owner");
        });
        setupCode = null;
        return res.json(true);
      }
      check(typeof value.password === "string" && value.password.length <= 256);
      const account = (
        await db.query("select * from auth.users where email=$1", [
          String(value.email).trim().toLowerCase(),
        ])
      ).rows[0];
      const digest = await derive(value.password, account?.salt || token());
      const user = account && (await db.query(profile, [account.id])).rows[0];
      check(
        user &&
          timingSafeEqual(Buffer.from(account.password_hash, "hex"), digest),
        "Sign in failed",
        401,
      );
      const key = token();
      await db.query(
        "insert into bakery_private.sessions values($1,$2,now()+interval '8 hours')",
        [digestKey(key), user.id],
      );
      return res.json({ user, token: key });
    }
    const key = req.headers.authorization?.replace(/^Bearer /, "");
    check(key, "Sign in again", 401);
    const session = (
      await db.query(
        "select member as id from bakery_private.sessions where digest=$1 and expires>now()",
        [digestKey(key)],
      )
    ).rows[0];
    check(session, "Sign in again", 401);
    if (action === "logout") {
      await db.query("delete from bakery_private.sessions where digest=$1", [
        digestKey(key),
      ]);
      return res.json(true);
    }
    const result = await db.transaction(async (tx) => {
      const user = (await tx.query(profile, [session.id])).rows[0];
      check(user, "Account inactive", 401);
      if (action === "revision")
        return (await tx.query("select revision from bakery_private.changes"))
          .rows[0].revision;
      if (action !== "list")
        await tx.query("update bakery_private.changes set revision=revision+1");
      if (action === "account") {
        check(
          user.role === "Owner" &&
            ["Baker", "Salesperson"].includes(value.role),
          "Owner required",
          403,
        );
        return newAccount(tx, value, value.role);
      }
      await tx.exec("set local role bg_authenticated");
      await tx.query("select set_config('bakery.user_id',$1,true)", [user.id]);
      const output = await operation(tx, req.body);
      if (
        action === "call" &&
        req.body.table === "manage_staff" &&
        value.enabled === false
      ) {
        await tx.exec("reset role");
        await tx.query("delete from bakery_private.sessions where member=$1", [
          value.member,
        ]);
      }
      return output;
    });
    res.json(result);
  });
  app.use("/api/guard", (_req, res) => res.sendStatus(404));
  if (hosted !== true) {
    app.use("/api", (_req, res) => res.sendStatus(404));
    app.use(express.static(resolve("dist")));
    app.get(/.*/, (_req, res) => res.sendFile(resolve("dist/index.html")));
  }
  app.use((err, _req, res, _next) => {
    const status = err.status || (err.code === "42501" ? 403 : 400);
    const message =
      err.code === "23505"
        ? "That record already exists"
        : err.code === "P0001" || (err.status && !err.type)
          ? err.message
          : "Unable to complete request. Check the values and permissions.";
    res.status(status).json({ error: message });
  });
  return app;
}
