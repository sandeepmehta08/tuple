/** POST /public/contact: messages are stored without an account. */
import "./support/env";
import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import "@tuple/models";
import { createPublicRouter, type PublicRouterOptions } from "../src/routes/public";
import { errorHandler, notFoundHandler } from "../src/middleware/error";

let server: MongoMemoryServer;

function makeApp(opts: PublicRouterOptions = {}) {
  const app = express();
  app.use("/public", express.json({ limit: "24kb" }), createPublicRouter({ turnstileSecret: "", ...opts }));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

describe("contact form", () => {
  before(async () => {
    server = await MongoMemoryServer.create();
    await mongoose.connect(server.getUri(), { dbName: "tuple_public_test" });
  });
  after(async () => {
    await mongoose.disconnect();
    await server.stop();
  });
  beforeEach(async () => {
    for (const c of await mongoose.connection.db!.collections()) await c.deleteMany({});
  });

  it("stores contact messages", async () => {
    const app = makeApp();
    const res = await request(app)
      .post("/public/contact")
      .send({ name: "Asha", email: "asha@example.com", topic: "Question", message: "Does Tuple support Atlas?" });
    assert.equal(res.status, 201);
    const count = await mongoose.connection.db!.collection("contactmessages").countDocuments();
    assert.equal(count, 1);
  });
});
