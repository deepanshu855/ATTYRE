import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import passport from "passport";
import { openShop } from "./shop-fixture.js";

test("deployed Google login supports existing accounts and multiple buyers without phones", async t => {
  const publicOrigin = "https://attyre.example";
  const { origin } = await openShop(t, { NODE_ENV: "production", APP_ORIGIN: publicOrigin });
  const User = mongoose.model("user");
  await User.init();

  // Reproduce an existing installation before testing its first new signups.
  await User.collection.dropIndex("unique_contact_when_present");
  await User.collection.createIndex({ contact: 1 }, { unique: true });
  const { migrateContactIndex } = await import("../src/models/user.model.js");
  await migrateContactIndex();
  await migrateContactIndex();
  assert.ok(!(await User.collection.indexes()).some(i => i.name === "contact_1"));

  const seller = await User.create({
    email: "seller@example.com", fullName: "Seller", password: "test-password",
    contact: "1234567890", role: "seller",
  });
  await assert.rejects(User.create({
    email: "duplicate@example.com", fullName: "Duplicate", googleId: "duplicate", contact: seller.contact,
  }), { code: 11000 });

  // Only Google's external token and profile endpoints are simulated.
  const google = passport._strategy("google")._oauth2;
  t.mock.method(google, "getOAuthAccessToken", (code, params, done) => {
    assert.equal(params.redirect_uri, publicOrigin + "/api/auth/google/callback");
    done(null, code);
  });
  t.mock.method(google, "get", (_url, id, done) => done(null, JSON.stringify({
    sub: id, name: id, email: id + "@example.com", email_verified: true,
  })));

  function checkCookie(cookie) {
    assert.match(cookie, /; HttpOnly/);
    assert.match(cookie, /; Secure/);
    assert.match(cookie, /; SameSite=Lax/);
    assert.match(cookie, /; Path=\//);
  }
  async function signIn(id) {
    const start = await fetch(origin + "/api/auth/google", { redirect: "manual" });
    const location = new URL(start.headers.get("location"));
    assert.equal(location.searchParams.get("redirect_uri"), publicOrigin + "/api/auth/google/callback");
    const stateCookie = start.headers.get("set-cookie");
    checkCookie(stateCookie);
    const callback = await fetch(origin + "/api/auth/google/callback?" + new URLSearchParams({
      state: location.searchParams.get("state"), code: id,
    }), { redirect: "manual", headers: { cookie: stateCookie.split(";")[0] } });
    assert.equal(callback.headers.get("location"), publicOrigin + "/");
    const session = callback.headers.getSetCookie().find(c => c.startsWith("token="));
    checkCookie(session);
    const me = await fetch(origin + "/api/auth/get-me", { headers: { cookie: session.split(";")[0] } });
    checkCookie(me.headers.get("set-cookie"));
    return (await me.json()).user;
  }

  const first = await signIn("first");
  assert.equal(first.role, "buyer");
  assert.notEqual((await signIn("second")).id, first.id);
  assert.equal((await signIn("first")).id, first.id);
  assert.equal((await signIn("seller")).id, seller.id);
  assert.equal((await signIn("seller")).role, "seller");
  const login = await fetch(origin + "/api/auth/login", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: seller.email, password: "test-password" }),
  });
  assert.equal(login.status, 201);
  checkCookie(login.headers.get("set-cookie"));
  const logout = await fetch(origin + "/api/auth/logout");
  checkCookie(logout.headers.get("set-cookie"));
  assert.match(logout.headers.get("set-cookie"), /^token=;/);
  const canceled = await fetch(origin + "/api/auth/google/callback?error=access_denied", { redirect: "manual" });
  assert.equal(canceled.headers.get("location"), publicOrigin + "/login?google=failed");
  const unknown = await fetch(origin + "/api/unknown", { headers: { accept: "text/html" } });
  assert.equal(unknown.status, 404);
  assert.match(unknown.headers.get("content-type"), /application\/json/);
});
