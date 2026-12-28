import fs from "node:fs";
import path from "node:path";

/** Starts a real PostgreSQL engine in memory with the sample shop loaded. */
export async function startPostgres(extraSql = "") {
  const { PGlite } = await import("@electric-sql/pglite");
  const { PGLiteSocketServer } = await import("@electric-sql/pglite-socket");
  const db = await PGlite.create();
  await db.exec(fs.readFileSync(path.join(__dirname, "../../../../sample-data/shop.sql"), "utf8") + extraSql);
  const server: any = new PGLiteSocketServer({ db, port: 0, host: "127.0.0.1" });
  const listening = new Promise<number>((resolve) =>
    server.addEventListener("listening", (e: any) => resolve(e.detail.port))
  );
  await server.start();
  const port = await listening;
  return {
    db,
    uri: `postgresql://postgres:postgres@127.0.0.1:${port}/postgres`,
    stop: async () => {
      await server.stop();
      await db.close();
    },
  };
}
