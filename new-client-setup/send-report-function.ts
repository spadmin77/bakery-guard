// Supabase Edge Function. Authenticate via a user-scoped, rate-limited Postgres RPC.
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
function reply(message: string, status: number) {
  return Response.json({ message }, { status, headers });
}
export async function report(
  request: Request,
  env: (key: string) => string | undefined,
  send = fetch,
) {
  if (request.method === "OPTIONS") return new Response(null, { headers });
  if (request.method !== "POST") return reply("Use POST.", 405);
  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer "))
    return reply("Sign in first.", 401);
  const key = env("RESEND_API_KEY"),
    from = env("REPORT_FROM_EMAIL"),
    recipient = env("REPORT_TO_EMAIL")?.trim();
  if (!from || !key || !recipient || !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(recipient))
    return reply("Report delivery has not been configured.", 503);
  const body = await request.json().catch(() => null);
  if (
    !["Bug", "Improvement", "Other"].includes(body?.type) ||
    typeof body.message !== "string" ||
    !body.message.trim() ||
    body.message.length > 3000
  )
    return reply("Check the report type and message.", 400);
  try {
    const check = await send(
      env("SUPABASE_URL") + "/rest/v1/rpc/reserve_report",
      {
        method: "POST",
        body: "{}",
        headers: {
          authorization,
          apikey: JSON.parse(env("SUPABASE_PUBLISHABLE_KEYS") || "{}").default ?? env("SUPABASE_ANON_KEY")!,
          "Content-Type": "application/json",
        },
      },
    );
    const reporter = await check.json();
    if (!check.ok || !reporter?.name)
      return reporter?.message === "Wait a minute"
        ? reply("Please wait one minute between reports.", 429)
        : reply("Sign in with an active staff account.", 403);
    const mail = await send("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key,
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        subject: "Bakery Guard · " + body.type,
        text: [
          reporter.business || env("SUPABASE_URL"),
          reporter.name + " (" + reporter.role + ")",
          body.message.trim(),
        ].join("\n\n"),
      }),
    });
    if (mail.ok && (await mail.json()).id)
      return reply("Report submitted.", 200);
  } catch {
    /* Keep provider diagnostics and secrets off the client. */
  }
  return reply("Delivery could not be confirmed. Try again in a minute.", 502);
}

if (typeof Deno !== "undefined")
  Deno.serve((request) => report(request, (key) => Deno.env.get(key)));
