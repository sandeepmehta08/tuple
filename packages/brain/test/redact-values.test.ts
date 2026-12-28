import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  detectSensitiveFields,
  isSensitiveFieldName,
  redactValue,
  tokenizeFieldName,
} from "../src/bridges/redact";
import { rowsToTable, toPlain } from "../src/bridges/rows";

describe("redaction", () => {
  test("detects sensitive field names and binary blobs", () => {
    const found = detectSensitiveFields([
      { path: "name", types: ["string"] },
      { path: "password", types: ["string"] },
      { path: "auth.jwt", types: ["string"] },
      { path: "apiKey", types: ["string"] },
      { path: "api_key", types: ["string"] },
      { path: "plot_embedding", types: ["binary"] },
      { path: "email", types: ["string"] },
      { path: "year", types: ["number"] },
    ]);
    assert.deepEqual(found, ["password", "auth.jwt", "apiKey", "api_key", "plot_embedding"]);
  });

  test("tokenises camelCase, snake_case, kebab-case and digits", () => {
    assert.deepEqual(tokenizeFieldName("apiKey2"), ["api", "key"]);
    assert.deepEqual(tokenizeFieldName("refresh_token"), ["refresh", "token"]);
    assert.deepEqual(tokenizeFieldName("client-secret"), ["client", "secret"]);
    assert.deepEqual(tokenizeFieldName("HTTPAccessToken"), ["http", "access", "token"]);
  });

  const MUST_FLAG = [
    "password",
    "passwordHash",
    "api_key",
    "apiKey",
    "accessToken",
    "refreshToken",
    "privateKey",
    "cardNumber",
    "ssn",
    "otp",
    "salt",
    "clientSecret",
    "card_number",
    "creditCard",
    "session-token",
    "authHash",
    "user_pwd",
    "cvv2",
  ];
  const MUST_NOT_FLAG = [
    "businessName",
    "className",
    "footprint",
    "hashtags",
    "tokensUsed",
    "secretary",
    "tokenCount",
    "token",
    "hash",
    "key",
    "primaryKey",
    "keywords",
    "email",
    "name",
  ];
  for (const name of MUST_FLAG) {
    test(`flags ${name}`, () => {
      assert.equal(isSensitiveFieldName(name), true);
      assert.deepEqual(detectSensitiveFields([{ path: `a.${name}`, types: ["string"] }]), [`a.${name}`]);
    });
  }
  for (const name of MUST_NOT_FLAG) {
    test(`does not flag ${name}`, () => {
      assert.equal(isSensitiveFieldName(name), false);
      assert.deepEqual(detectSensitiveFields([{ path: name, types: ["string"] }]), []);
    });
  }

  test("skips fields that only hold bool, number or date values", () => {
    assert.deepEqual(
      detectSensitiveFields([
        { path: "passwordChangedAt", types: ["date"] },
        { path: "otpAttempts", types: ["number", "null"] },
        { path: "hasPassword", types: ["bool"] },
        { path: "password", types: ["string", "null"] },
        { path: "blob", types: ["binary"] },
        { path: "salt", types: ["null"] },
      ]).sort(),
      ["blob", "password", "salt"]
    );
  });

  test("redactValue removes hidden keys at any depth, including inside arrays", () => {
    const out = redactValue(
      { name: "a", password: "x", nested: { password: "y", ok: 1 }, list: [{ password: "z", v: 2 }] },
      new Set(["password"])
    );
    assert.deepEqual(out, { name: "a", nested: { ok: 1 }, list: [{ v: 2 }] });
  });
});

describe("toPlain", () => {
  test("shortens embedding vectors, long arrays and long strings", () => {
    const out = toPlain({
      vec: Array.from({ length: 768 }, () => 0.1),
      tags: Array.from({ length: 60 }, (_, i) => `t${i}`),
      text: "x".repeat(600),
    });
    assert.equal(out.vec, "[vector: 768 dims]");
    assert.equal(out.tags.length, 51);
    assert.equal(out.tags[50], "…10 more");
    assert.equal(out.text.length, 501);
  });
});

describe("rowsToTable", () => {
  test("flattens nested objects one level and joins arrays", () => {
    const t = rowsToTable([{ title: "A", imdb: { rating: 8.1, votes: 10 }, genres: ["Drama", "War"] }]);
    assert.deepEqual(t.columns, ["title", "imdb.rating", "imdb.votes", "genres"]);
    assert.equal(t.rows[0]["imdb.rating"], 8.1);
    assert.equal(t.rows[0].genres, "Drama, War");
  });

  test("caps columns and rows", () => {
    const wide = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`c${i}`, i]));
    const t = rowsToTable(Array.from({ length: 150 }, () => wide));
    assert.equal(t.columns.length, 12);
    assert.equal(t.rows.length, 100);
  });
});
