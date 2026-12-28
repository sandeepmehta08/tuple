// Runs the whole app on this computer, without MongoDB Atlas:
//   npm run local
// Starts a local MongoDB for accounts and chats, the sample shop, the API and the website.
// Accounts and chats are kept in the .tuple folder in your home directory.
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { MongoMemoryServer } from "mongodb-memory-server";

const dbPath = path.join(homedir(), ".tuple", "db");
mkdirSync(dbPath, { recursive: true });

console.log("Starting the local database (the first run downloads it, which can take a few minutes)...");
const mongo = await MongoMemoryServer.create({
  instance: { dbPath, dbName: "wup", storageEngine: "wiredTiger", ip: "127.0.0.1" },
});
await import("./sample-db.mjs");

const port = process.env.SAMPLE_DB_PORT ?? 5433;
const app = spawn("npm run dev", {
  stdio: "inherit",
  shell: true,
  env: {
    ...process.env,
    MONGODB_URI: mongo.getUri("wup"),
    SAMPLE_DATABASE_URL: `postgresql://postgres:postgres@127.0.0.1:${port}/postgres`,
    BRIDGE_ALLOW_PRIVATE_HOSTS: "true",
  },
});

app.on("exit", async (code) => {
  await mongo.stop({ doCleanup: false });
  process.exit(code ?? 0);
});
