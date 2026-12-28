import pg from "pg";
export function connect(connectionString) {
  if (!connectionString) throw Error("Database connection is missing");
  const pool = new pg.Pool({
    connectionString,
    max: 3,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 8000,
    allowExitOnIdle: true,
  });
  pool.on("error", (e) =>
    console.error("Idle database connection failed", e.code),
  );
  return {
    query: pool.query.bind(pool),
    close: () => pool.end(),
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await fn({
          query: client.query.bind(client),
          exec: client.query.bind(client),
        });
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
