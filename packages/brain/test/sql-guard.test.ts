import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { checkSql } from "../src/bridges/sql/guard";

const shop = { scope: [{ db: "public", collections: ["users", "orders"] }], redactions: { "public.users": ["password"] } };
const allowed = (sql: string, opts = {}) => assert.doesNotReject(checkSql(sql, opts), sql);
const blocked = (sql: string, why: RegExp, opts = {}) => assert.rejects(checkSql(sql, opts), why, sql);

describe("checkSql: read-only", () => {
  test("allows normal questions", async () => {
    await allowed("SELECT count(*) FROM orders");
    await allowed("select city, round(avg(total), 2) as avg_total from orders group by 1 order by 2 desc limit 5;");
    await allowed("WITH t AS (SELECT id FROM orders) SELECT * FROM t UNION ALL SELECT 1");
    await allowed("SELECT date_trunc('month', ordered_at), extract(year from ordered_at), trim(name) FROM orders");
    await allowed("SELECT rank() OVER (PARTITION BY city ORDER BY total DESC) FROM orders -- comment");
  });

  test("blocks anything that isn't one SELECT", async () => {
    for (const sql of ["DELETE FROM orders", "UPDATE orders SET id = 1", "DROP TABLE orders", "INSERT INTO orders VALUES (1)", "COPY orders TO '/tmp/x'", "SET ROLE admin", "EXPLAIN ANALYZE SELECT 1", "DO $$ BEGIN END $$", "COMMIT"]) {
      await blocked(sql, /Only SELECT/);
    }
    await blocked("SELECT 1; DROP TABLE orders", /exactly one/);
    await blocked("WITH d AS (DELETE FROM orders RETURNING *) SELECT * FROM d", /Only SELECT/);
    await blocked("SELECT * INTO copied FROM orders", /INTO/);
    await blocked("SELECT * FROM orders FOR UPDATE", /FOR UPDATE/);
    await blocked("SELEC 1", /syntax error/);
    await blocked("   ", /one SQL SELECT/);
  });

  test("blocks functions outside the safe list", async () => {
    for (const fn of ["pg_sleep(10)", "pg_read_file('/etc/passwd')", "dblink('host=x', 'select 1')", "query_to_xml('select 1', true, true, '')", "set_config('a', 'b', false)", "lo_import('/etc/passwd')", "nextval('orders_id_seq')", "public.lower('x')"]) {
      await blocked(`SELECT ${fn}`, /not allowed/);
    }
  });

  test("drops the trailing semicolon and keeps non-ASCII text intact", async () => {
    assert.equal((await checkSql("SELECT 'café ₹' AS x ;  -- done")).sql, "SELECT 'café ₹' AS x");
  });
});

describe("checkSql: tables", () => {
  test("only shared tables", async () => {
    await allowed("SELECT id FROM public.orders", shop);
    await blocked("SELECT id FROM salaries", /isn't shared/, shop);
    await blocked("SELECT id FROM hr.orders", /isn't shared/, shop);
    await blocked("SELECT (SELECT max(id) FROM salaries) FROM orders", /isn't shared/, shop);
    await blocked("SELECT id FROM orders WHERE id IN (SELECT id FROM salaries)", /isn't shared/, shop);
  });

  test("never system tables, even with no scope set", async () => {
    await blocked("SELECT * FROM pg_shadow", /System tables/);
    await blocked("SELECT * FROM pg_catalog.pg_user", /System tables/);
    await blocked("SELECT * FROM information_schema.tables", /System tables/);
  });

  test("a WITH name can't be used to hide a real table", async () => {
    await blocked("WITH salaries AS (SELECT * FROM salaries) SELECT * FROM salaries", /isn't shared/, shop);
    await blocked("SELECT * FROM salaries, (WITH salaries AS (SELECT 1) SELECT * FROM salaries) x", /isn't shared/, shop);
    await allowed("WITH RECURSIVE n AS (SELECT 1 AS i UNION ALL SELECT i + 1 FROM n WHERE i < 5) SELECT i FROM n", shop);
  });
});

describe("checkSql: hidden columns", () => {
  test("can't be selected, filtered, sorted or joined on", async () => {
    await blocked("SELECT password FROM users", /hidden/, shop);
    await blocked("SELECT u.password AS x FROM users u", /hidden/, shop);
    await blocked("SELECT id FROM users WHERE password LIKE 'a%'", /hidden/, shop);
    await blocked("SELECT id FROM users ORDER BY password", /hidden/, shop);
    await blocked("SELECT users.id FROM users JOIN orders USING (password)", /hidden/, shop);
    await blocked("SELECT users.id FROM users NATURAL JOIN orders", /hidden/, shop);
  });

  test("can't be reached through * or whole rows", async () => {
    await blocked("SELECT * FROM users", /hidden/, shop);
    await blocked("SELECT u.* FROM users u", /hidden/, shop);
    await blocked("TABLE users", /hidden/, shop);
    await blocked("SELECT u FROM users u", /whole rows/, shop);
    await blocked("SELECT row_to_json(users) FROM users", /whole rows/, shop);
    await blocked("SELECT (u).password FROM users u", /hidden/, shop);
    await blocked("SELECT x.c FROM (SELECT * FROM users) AS x(a, b, c)", /hidden/, shop);
    await blocked("WITH x(a, b) AS (SELECT * FROM users) SELECT b FROM x", /hidden/, shop);
  });

  test("other columns and tables still work", async () => {
    await allowed("SELECT id, name FROM users", shop);
    await allowed("SELECT count(*) FROM users", shop);
    await allowed("SELECT * FROM orders", shop);
  });
});
