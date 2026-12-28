import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { Connection } from "@tuple/models";

process.env.ENCRYPTION_KEY ||= "test-encryption-key";
process.env.BRIDGE_ALLOW_PRIVATE_HOSTS = "true";
delete process.env.GEMINI_API_KEY;

import { cryptoService } from "../src/utils/crypto";
import { SAMPLE_BRIDGE_NAME, createSampleBridge } from "../src/bridges/sample";
import { SCAN_INTERRUPTED_MESSAGE, recoverStuckScans, scanConnection } from "../src/bridges/scan";
import { describeSqlError, listTables, maskUri, parsePostgresUrl, readOnly, sql_describe, sql_query, withSqlClient } from "../src/bridges/sql";
import { UNREACHABLE_HOST_MESSAGE, isBlockedAddress, resolvePublicHost } from "../src/bridges/net/ssrf";
import { startPostgres } from "./helpers/postgres";

let mongo: MongoMemoryServer;
let pg: Awaited<ReturnType<typeof startPostgres>>;
const userId = String(new mongoose.Types.ObjectId());
let id: string;
const records: any[] = [];
const ctx = () => ({ userId, onQuery: (r: any) => void records.push(r) });

const addConnection = (extra = {}) =>
  Connection.create({ userId, name: `Shop ${Math.random()}`, type: "postgresql", config: cryptoService.encrypt(pg.uri), ...extra });

before(async () => {
  [mongo, pg] = await Promise.all([
    MongoMemoryServer.create(),
    startPostgres(`CREATE SCHEMA hr; CREATE TABLE hr.salaries (id int, amount numeric);
      CREATE TABLE types_demo (big bigint, small bigint, day date, at timestamptz, data jsonb, raw bytea, nothing text);
      INSERT INTO types_demo VALUES (9007199254740993, 42, '2026-01-31', '2026-01-31 10:00+00', '{"a":{"b":1}}', '\\x00ff', NULL);`),
  ]);
  await mongoose.connect(mongo.getUri());
  const conn: any = await addConnection({ scope: [{ db: "public", collections: ["*"] }] });
  id = String(conn._id);
  await scanConnection(id);
});
after(async () => {
  await mongoose.disconnect();
  await Promise.all([mongo.stop(), pg.stop()]);
});

describe("scanning", () => {
  test("stores tables, counts, types and joins, and hides sensitive columns", async () => {
    const conn: any = await Connection.findById(id).lean();
    assert.equal(conn.metadata.status, "active", conn.metadata.lastError);
    assert.deepEqual(conn.schemaCache.dbs.map((d: any) => d.name), ["public"]);
    const table = (n: string) => conn.schemaCache.dbs[0].collections.find((c: any) => c.name === n);
    assert.equal(table("orders").count, 300);
    assert.deepEqual(table("orders").foreignKeys, ["customer_id -> public.customers.id"]);
    assert.deepEqual(table("products").fields.map((f: any) => f.types[0]), ["number", "text", "text", "number", "number"]);
    assert.deepEqual(conn.redactedFields["public.customers"], ["password_hash"]);
    assert.ok(conn.suggestions.length > 0);
  });

  test("an edit the user makes during a scan is kept, and hidden names never reach the AI", async () => {
    const conn: any = await addConnection({ scope: [{ db: "public", collections: ["*"] }] });
    let digest = "";
    await scanConnection(String(conn._id), {
      suggest: async (d) => {
        digest = d;
        await Connection.updateOne({ _id: conn._id }, { $set: { redactedFields: { "public.customers": ["email"] } }, $inc: { redactionsVersion: 1 } });
        return ["How many orders?", "  ", 42 as any];
      },
    });
    const saved: any = await Connection.findById(conn._id).lean();
    assert.deepEqual(saved.redactedFields["public.customers"], ["email"]);
    assert.deepEqual(saved.suggestions, ["How many orders?"]);
    assert.doesNotMatch(digest, /password_hash/);
    await assert.doesNotReject(scanConnection("not-an-id"));
  });

  test("a wrong address becomes a readable error, without the password", async () => {
    const conn: any = await addConnection({ config: cryptoService.encrypt("postgresql://u:topsecret@127.0.0.1:1/db") });
    await scanConnection(String(conn._id));
    const saved: any = await Connection.findById(conn._id).lean();
    assert.equal(saved.metadata.status, "error");
    assert.match(saved.metadata.lastError, /Couldn't reach/);
    assert.doesNotMatch(saved.metadata.lastError, /topsecret/);
  });

  test("recovers scans interrupted by a restart", async () => {
    const conn: any = await addConnection({ metadata: { status: "scanning" } });
    await Connection.collection.updateOne({ _id: conn._id }, { $set: { "metadata.scanStartedAt": new Date(0) } });
    assert.equal(await recoverStuckScans(), 1);
    assert.equal(((await Connection.findById(conn._id).lean()) as any).metadata.lastError, SCAN_INTERRUPTED_MESSAGE);
  });
});

describe("sql_query", () => {
  test("returns real rows and records the SQL", async () => {
    const res = await sql_query(
      { connectionId: id, sql: "SELECT p.category, sum(i.quantity * i.unit_price) AS revenue FROM order_items i JOIN products p ON p.id = i.product_id GROUP BY 1 ORDER BY 2 DESC;" },
      ctx()
    );
    assert.equal(res.success, true, res.error);
    assert.equal(res.rows.length, 4);
    assert.equal(typeof res.rows[0].revenue, "number");
    assert.ok(res.rows[0].revenue >= res.rows[3].revenue);
    const rec = records.at(-1);
    assert.equal(rec.collection, "order_items, products");
    assert.match(rec.query, /^SELECT p\.category/);
  });

  test("caps rows and says so", async () => {
    const res = await sql_query({ connectionId: id, sql: "SELECT id FROM orders ORDER BY id" }, ctx());
    assert.equal(res.rows.length, 100);
    assert.equal(res.truncated, true);
    assert.equal(res.rows[99].id, 100);
  });

  test("converts types safely and keeps repeated column names", async () => {
    const res = await sql_query({ connectionId: id, sql: "SELECT big, small, day, data, nothing, small AS big FROM types_demo" }, ctx());
    const row = res.rows[0];
    assert.equal(row.big, "9007199254740993"); // too large for a JavaScript number
    assert.equal(row.small, 42);
    assert.equal(row.day, "2026-01-31");
    assert.deepEqual(row.data, { a: { b: 1 } });
    assert.equal(row.nothing, null);
    assert.equal(row.big_2, 42);
  });

  test("hides sensitive columns, unshared schemas and other users' connections", async () => {
    assert.match((await sql_query({ connectionId: id, sql: "SELECT * FROM customers" }, ctx())).error, /hidden for privacy/);
    assert.match((await sql_query({ connectionId: id, sql: "SELECT * FROM hr.salaries" }, ctx())).error, /isn't shared/);
    const stranger = { userId: String(new mongoose.Types.ObjectId()) };
    assert.match((await sql_query({ connectionId: id, sql: "SELECT 1" }, stranger)).error, /not found/);
    const other = { userId, allowedConnectionIds: [String(new mongoose.Types.ObjectId())] };
    assert.match((await sql_query({ connectionId: id, sql: "SELECT 1" }, other)).error, /isn't enabled/);
  });

  test("passes SQL mistakes back so the AI can fix them", async () => {
    const res = await sql_query({ connectionId: id, sql: "SELECT nme FROM products" }, ctx());
    assert.equal(res.success, false);
    assert.match(res.error, /nme/);
  });

  test("the transaction itself refuses writes, even without the guard", async () => {
    await assert.rejects(
      withSqlClient(pg.uri, (c) => readOnly(c, () => c.query("DELETE FROM order_items"))),
      (err) => /read-only/.test(describeSqlError(err))
    );
  });
});

describe("sql_describe", () => {
  test("lists tables, and describes one without its hidden columns", async () => {
    const list = await sql_describe({ connectionId: id }, ctx());
    assert.ok(list.tables!.some((t: any) => t.table === "public.orders" && t.rows === 300));
    const one = await sql_describe({ connectionId: id, table: "customers" }, ctx());
    assert.deepEqual(one.hiddenColumns, ["password_hash"]);
    assert.equal(one.sampleRows!.length, 3);
    assert.doesNotMatch(JSON.stringify(one.sampleRows), /not-a-real-hash/);
    assert.match((await sql_describe({ connectionId: id, table: "hr.salaries" }, ctx())).error, /no shared table/);
  });
});

describe("sample database", () => {
  test("is skipped when not configured, and ready at once when it is", async () => {
    delete process.env.SAMPLE_DATABASE_URL;
    assert.equal(await createSampleBridge(userId), null);
    process.env.SAMPLE_DATABASE_URL = pg.uri;
    const conn = await createSampleBridge(userId);
    delete process.env.SAMPLE_DATABASE_URL;
    assert.equal(conn.name, SAMPLE_BRIDGE_NAME);
    assert.equal(conn.isSystem, true);
    assert.notEqual(conn.config, pg.uri);
    assert.equal((await sql_query({ connectionId: String(conn._id), sql: "SELECT count(*) AS n FROM products" }, ctx())).rows[0].n, 10);
  });
});

describe("addresses and URLs", () => {
  test("private addresses are refused, including through DNS", async () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "192.168.1.1", "169.254.169.254", "::1", "::ffff:127.0.0.1", "fd00::1"]) {
      assert.equal(isBlockedAddress(ip), true, ip);
    }
    await assert.rejects(resolvePublicHost("evil.example", async () => ["8.8.8.8", "10.0.0.1"]), { message: UNREACHABLE_HOST_MESSAGE });
    assert.equal(await resolvePublicHost("ok.example", async () => ["2606:4700::1", "8.8.8.8"]), "8.8.8.8");
    process.env.BRIDGE_ALLOW_PRIVATE_HOSTS = "false";
    try {
      await assert.rejects(withSqlClient(pg.uri, listTables), { message: UNREACHABLE_HOST_MESSAGE });
    } finally {
      process.env.BRIDGE_ALLOW_PRIVATE_HOSTS = "true";
    }
  });

  test("URL parts are decoded, and host overrides in the query string are ignored", () => {
    const url = parsePostgresUrl("postgresql://me:p%40ss@db.example.com/shop?host=127.0.0.1&sslmode=require");
    assert.deepEqual(url, { user: "me", password: "p@ss", host: "db.example.com", port: 5432, database: "shop", sslmode: "require" });
    assert.throws(() => parsePostgresUrl("mysql://a:b@c/d"), /PostgreSQL URL/);
    assert.equal(maskUri("at postgresql://me:secret@db/x"), "at postgresql://me:****@db/x");
  });
});
