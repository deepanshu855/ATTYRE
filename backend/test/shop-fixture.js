import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

export async function openShop(t, environment = {}) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "attyre-test-"));
  const listener = net.createServer().listen(0, "127.0.0.1");
  await once(listener, "listening");
  const host = "127.0.0.1:" + listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const mongo = spawn(process.env.TEST_MONGOD_BINARY || "mongod", [
    "--dbpath", directory, "--port", host.split(":")[1], "--bind_ip", "127.0.0.1",
    "--replSet", "shop", "--logpath", path.join(directory, "mongo.log"),
  ], { windowsHide: true, stdio: "ignore" });
  await once(mongo, "spawn");
  const stopped = once(mongo, "exit");
  t.after(async () => {
    await mongoose.disconnect();
    mongo.kill();
    await stopped;
    assert.equal(path.dirname(directory), path.resolve(os.tmpdir()));
    await rm(directory, { recursive: true, force: true, maxRetries: 3 });
  });
  const uri = "mongodb://" + host;
  const bootstrap = new mongoose.mongo.MongoClient(uri + "/?directConnection=true");
  try {
    await bootstrap.connect();
    await bootstrap.db("admin").command({ replSetInitiate: { _id: "shop", members: [{ _id: 0, host }] } });
  } finally {
    await bootstrap.close();
  }

  Object.assign(process.env, {
    MONGO_URI: uri + "/shop?replicaSet=shop", JWT_SECRET: randomUUID(),
    GOOGLE_CLIENT_ID: "test", GOOGLE_CLIENT_SECRET: "test",
    IMAGEKIT_PUBLIC_KEY: "test", IMAGEKIT_PRIVATE_KEY: "test",
    RAZORPAY_KEY_ID: "test", RAZORPAY_KEY_SECRET: randomUUID(), RAZORPAY_WEBHOOK_SECRET: randomUUID(),
    NODE_ENV: "test", APP_ORIGIN: "", PORT: "3000", ...environment,
  });
  await mongoose.connect(process.env.MONGO_URI);
  const { default: app } = await import("../src/app.js");
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise(resolve => server.close(resolve)));
  const users = mongoose.model("user");
  async function account(name, role = "buyer") {
    const user = await users.create({ fullName: name, role, email: name + "@example.test", contact: name, password: "test-password" });
    return jwt.sign({ id: user.id }, process.env.JWT_SECRET);
  }
  async function request(token, method, route, body, headers = {}) {
    const response = await fetch("http://127.0.0.1:" + server.address().port + route, {
      method, headers: { cookie: "token=" + token, "content-type": "application/json", ...headers },
      body: body && JSON.stringify(body),
    });
    const result = await response.text();
    return { status: response.status, data: response.headers.get("content-type")?.includes("json") ? JSON.parse(result) : result };
  }
  return { account, request, origin: "http://127.0.0.1:" + server.address().port };
}
