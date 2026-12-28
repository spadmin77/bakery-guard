import { connect } from "./postgres.mjs";
import { migrate } from "./schema.mjs";
const db = connect(process.env.MIGRATION_DATABASE_URL);
try {
  await migrate(db);
  console.log("Schema ready");
} finally {
  await db.close();
}
