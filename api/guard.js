import { createApp } from "../server/app.mjs";
import { connect } from "../server/postgres.mjs";
let app;
export default function handler(req, res) {
  if (!process.env.DATABASE_URL) {
    res.setHeader("Cache-Control", "no-store");
    res.statusCode = 503;
    return res.end(
      JSON.stringify({ error: "Database configuration required" }),
    );
  }
  const code = process.env.OWNER_SETUP_CODE;
  app ??= createApp(
    connect(process.env.DATABASE_URL),
    code?.length >= 24 ? code : undefined,
    true,
  );
  return app(req, res);
}
