import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { MAX_DIGEST_CHARS, buildBridgeDigest } from "../src/bridges/digest";
import { templateSuggestions } from "../src/bridges/scan";

const conn = (overrides: any = {}) => ({
  _id: "65a000000000000000000001",
  name: "Movies",
  type: "postgresql",
  scope: [],
  redactedFields: { "public.users": ["password"] },
  schemaCache: {
    dbs: [
      {
        name: "public",
        collections: [
          { name: "movies", count: 21349, fields: [{ path: "title", types: ["string"] }, { path: "year", types: ["number"] }] },
          { name: "users", count: 185, fields: [{ path: "email", types: ["string"] }, { path: "password", types: ["string"] }] },
        ],
      },
    ],
  },
  ...overrides,
});

describe("buildBridgeDigest", () => {
  test("lists collections with counts and field types", () => {
    const d = buildBridgeDigest([conn()]);
    assert.match(d, /connectionId: 65a000000000000000000001/);
    assert.match(d, /public\.movies \(21,349 rows\): title:string, year:number/);
  });

  test("never mentions hidden columns", () => {
    const d = buildBridgeDigest([conn()]);
    assert.doesNotMatch(d, /password/);
    assert.match(d, /public\.users \(185 rows\): email:string/);
  });

  test("shows how tables join", () => {
    const orders = { name: "orders", count: 3, fields: [{ path: "user_id", types: ["number"] }], foreignKeys: ["user_id -> public.users.id"] };
    const d = buildBridgeDigest([conn({ schemaCache: { dbs: [{ name: "public", collections: [orders] }] } })]);
    assert.match(d, /user_id:number \| joins: user_id -> public\.users\.id/);
  });

  test("respects the bridge scope", () => {
    const d = buildBridgeDigest([conn({ scope: [{ db: "public", collections: ["movies"] }] })]);
    assert.match(d, /public\.movies/);
    assert.doesNotMatch(d, /public\.users/);
  });

  test("tells the model to explore when the schema isn't scanned yet", () => {
    const d = buildBridgeDigest([conn({ schemaCache: undefined, metadata: { status: "scanning" } })]);
    assert.match(d, /schema scan in progress/);
  });

  test("falls back to collection names when field lists exceed the budget", () => {
    const many = Array.from({ length: 80 }, (_, i) => ({
      name: `collection_${i}`,
      count: i,
      fields: Array.from({ length: 30 }, (_, j) => ({ path: `field_number_${j}`, types: ["string"] })),
    }));
    const d = buildBridgeDigest([conn({ schemaCache: { dbs: [{ name: "big", collections: many }] } })]);
    assert.ok(d.length <= MAX_DIGEST_CHARS + 120);
    assert.doesNotMatch(d, /field_number_0/);
    assert.match(d, /sql_describe/);
  });

  test("template suggestions use the biggest collections", () => {
    const s = templateSuggestions(conn());
    assert.equal(s[0], "How many movies are there?");
    assert.ok(s.length > 0 && s.length <= 5);
  });
});
