import assert from "node:assert/strict";
import { report } from "../supabase/functions/send-report/index.ts";
const env = (name) =>
  name === "REPORT_TO_EMAIL" ? "support@example.invalid" :
  name === "SUPABASE_PUBLISHABLE_KEYS" ? JSON.stringify({default:"mock-public"}) : name === "SUPABASE_URL" ? "https://test.invalid" : "mock";
const req = (message = "Help", auth = true) =>
  new Request("https://invalid.test", {
    method: "POST",
    headers: auth ? { Authorization: "Bearer mock" } : {},
    body: JSON.stringify({
      message,
      type: "Bug",
      to: "ignored@example.invalid",
    }),
  });
const calls = [];
const provider = async (url, opts) => {
  calls.push(url);
  if (url.endsWith("/reserve_report"))
    return Response.json({
      name: "Clerk",
      role: "Salesperson",
      business: "Bakery",
    });
  const body = JSON.parse(opts.body);
  assert.deepEqual(body.to, ["support@example.invalid"]);
  assert.match(body.text, /Clerk/);
  return Response.json({ id: "sent" });
};
assert.equal((await report(req("Help", false), env, provider)).status, 401);
assert.equal((await report(req(" "), env, provider)).status, 400);
assert.equal((await report(req(), () => undefined, provider)).status, 503);
assert.equal(
  (
    await report(req(), env, async () =>
      Response.json({ message: "Wait a minute" }, { status: 400 }),
    )
  ).status,
  429,
);
assert.equal((await report(req(), env, provider)).status, 200);
assert.equal(calls.length, 2);
assert.equal(
  (
    await report(req(), env, async (url) =>
      url.endsWith("/reserve_report")
        ? Response.json({ name: "A" })
        : new Response("", { status: 500 }),
    )
  ).status,
  502,
);
console.log(
  "Report recipient, sign-in, validation, rate limit and provider failure passed with no external email",
);
