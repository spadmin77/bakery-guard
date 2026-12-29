// Offline Supabase HTTP fixture. Never linked to a remote project.
import express from "express";
import { resolve } from "node:path";
import { operation, check } from "./operations.mjs";
export function createApp(db, password) {
  const app = express(),
    sessions = new Map();
  app.use(express.json({ limit: "512kb" }));
  async function register(email, name, role) {
    await db.transaction(async (tx) => {
      await tx.query(
        "insert into bakery_private.registrations values(lower($1),$2,$3)",
        [email, name, role],
      );
      await tx.query(
        "insert into auth.users(email,email_confirmed_at) values(lower($1),now())",
        [email],
      );
    });
  }
  async function login(value) {
    const user = (
      await db.query("select id,email from auth.users where email=lower($1)", [
        value.email,
      ])
    ).rows[0];
    check(user && value.password === password, "Sign in failed", 401);
    const token = crypto.randomUUID();
    sessions.set(token, user.id);
    return {
      user,
      token,
      access_token: token,
      token_type: "bearer",
      refresh_token: crypto.randomUUID(),
      expires_in: 3600,
    };
  }
  app.post("/auth/v1/token", async (req, res) =>
    res.json(await login(req.body)),
  );
  app.use(async (req, res, next) => {
    if (
      !req.path.startsWith("/rest/v1/") &&
      req.path !== "/fixture" &&
      req.path !== "/auth/v1/logout"
    )
      return next();
    const key = req.headers.authorization?.slice(7);
    let { action, value, table } = req.body || {};
    if (req.path === "/fixture") {
      if (action === "setup") {
        await register(value.email, value.name, "Owner");
        return res.json(true);
      }
      if (action === "login") return res.json(await login(value));
    }
    const uid = sessions.get(key);
    check(uid, "Sign in", 401);
    const member = (
      await db.query("select role from profiles where active and id=$1", [uid])
    ).rows[0];
    check(member, "Inactive", 401);
    if (action === "logout" || req.path === "/auth/v1/logout") {
      sessions.delete(key);
      return res.json(true);
    }
    if (action === "account") {
      check(member.role === "Owner");
      await register(value.email, value.name, value.role);
      return res.json(true);
    }
    const rest = req.path.startsWith("/rest/v1/");
    if (rest) {
      action = req.path.includes("/rpc/")
        ? "call"
        : { GET: "list", POST: "insert", PATCH: "update", DELETE: "delete" }[
            req.method
          ];
      table = req.path.split("/").pop();
      value = req.body || {};
      if (req.query.version) value.version = Number(req.query.version.slice(3));
    }
    const result = await db.transaction(async (tx) => {
      await tx.exec("set local role authenticated");
      await tx.query("select set_config('bakery.user_id',$1,true)", [uid]);
      return operation(tx, {
        action,
        table,
        value,
        id: req.query.id?.slice(3),
        filter: req.query.status?.slice(3),
        offset: Number(req.query.offset || 0),
      });
    });
    if (action === "list" && rest) {
      let items = result.items;
      if (req.query.id)
        items = items.filter((x) => x.id === req.query.id.slice(3));
      return res.json(items);
    }
    res.json(result);
  });
  app.use(express.static(resolve("dist-test")));
  app.get(/.*/, (_req, res) => res.sendFile(resolve("dist-test/index.html")));
  app.use((e, _req, res, _next) =>
    res
      .status(e.code === "42501" ? 403 : e.status || 400)
      .json({ message: e.message }),
  );
  return app;
}
