import "./support/env";
import { test, describe, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { env } from "../src/config/env";
import { buildMeta } from "../src/routes/meta";
import { googleSignIn, type GoogleProfile } from "../src/services/googleSignIn";
import { ORIGIN, bearer, buildApp, clearDb, models, request, sessionCookie, startDb, stopDb } from "./support/usersHarness";

const { User } = models as any;
const app = buildApp();
const realVerify = googleSignIn.verify;
const PERSON: GoogleProfile = { id: "g-1", email: "Asha@Example.com", emailVerified: true, name: "Asha" };

const send = () => request(app).post("/auth/google").set("Origin", ORIGIN).send({ credential: "token" });
const as = (p: Partial<GoogleProfile>) => {
  googleSignIn.verify = async () => ({ ...PERSON, ...p });
};

before(startDb);
after(stopDb);
beforeEach(async () => {
  await clearDb();
  env.GOOGLE_CLIENT_ID = "test-client";
  as({});
});
afterEach(() => {
  googleSignIn.verify = realVerify;
  env.GOOGLE_CLIENT_ID = undefined;
});

describe("POST /auth/google", () => {
  test("creates an account the first time and reuses it afterwards", async () => {
    const first = await send();
    assert.equal(first.status, 200, JSON.stringify(first.body));
    assert.equal(first.body.user.email, "asha@example.com");
    assert.equal(first.body.user.hasPassword, false);
    assert.ok(sessionCookie(first));
    as({ email: "new@example.com" }); // the Google email changed, the account did not
    const second = await send();
    assert.equal(second.body.user.id, first.body.user.id);
    assert.equal(await User.countDocuments(), 1);
  });

  test("does not take over an existing password account", async () => {
    await request(app).post("/auth/signup").set("Origin", ORIGIN).send({ email: "asha@example.com", password: "correct horse battery" });
    const res = await send();
    assert.equal(res.status, 409);
    assert.match(res.body.error, /password/);
    assert.equal(sessionCookie(res), null);
  });

  test("refuses unverified emails and tokens Google did not sign", async () => {
    as({ emailVerified: false });
    assert.equal((await send()).status, 401);
    googleSignIn.verify = realVerify;
    assert.equal((await send()).status, 401);
    assert.equal(await User.countDocuments(), 0);
  });

  test("password login never works on a Google account", async () => {
    await send();
    const res = await request(app).post("/auth/login").set("Origin", ORIGIN).send({ email: "asha@example.com", password: "anything at all" });
    assert.equal(res.status, 401);
  });

  test("a Google account can be deleted without a password", async () => {
    const { body } = await send();
    const res = await request(app).delete("/user").set("Origin", ORIGIN).set(bearer(body.token)).send({ confirm: "DELETE" });
    assert.equal(res.status, 204, JSON.stringify(res.body));
    assert.equal(await User.countDocuments(), 0);
  });

  test("is off until a client ID is set", async () => {
    env.GOOGLE_CLIENT_ID = undefined;
    assert.equal((await send()).status, 404);
    assert.equal(buildMeta().googleClientId, undefined);
  });
});
