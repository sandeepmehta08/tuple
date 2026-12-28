// Runs the sample shop as a local PostgreSQL server, so you can try the app without
// installing a database. It lives in memory: stop it and every change is gone.
//   npm run sample-db
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const port = Number(process.env.SAMPLE_DB_PORT ?? 5433);
const db = await PGlite.create();
await db.exec(await readFile(new URL("../sample-data/shop.sql", import.meta.url), "utf8"));
const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 20 });
await server.start();
console.log(`Sample shop is ready: postgresql://postgres:postgres@127.0.0.1:${port}/postgres`);
console.log("Press Ctrl+C to stop.");

process.on("SIGINT", async () => {
  await server.stop();
  await db.close();
  process.exit(0);
});
