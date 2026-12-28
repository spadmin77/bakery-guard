import { createApp } from "./app.mjs";
import { connect } from "./postgres.mjs";
import { existsSync } from "node:fs";
const origin = new URL(process.env.PUBLIC_ORIGIN);
if (
  origin.protocol !== "https:" &&
  !["localhost", "127.0.0.1"].includes(origin.hostname)
)
  throw Error("Use an HTTPS public origin");
if (!existsSync("dist/index.html")) throw Error("Run npm run build first");
const db = connect(process.env.DATABASE_URL);
const code = process.env.OWNER_SETUP_CODE;
const app = createApp(db, code?.length >= 24 ? code : undefined, origin.origin);
const server = app.listen(
  Number(process.env.PORT || 3000),
  process.env.BIND_ADDRESS || "0.0.0.0",
  () => console.log("Bakery Guard listening on port", server.address().port),
);
function stop() {
  server.close(async () => {
    await db.close();
  });
}
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
