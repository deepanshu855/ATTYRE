import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { openShop } from "./shop-fixture.js";

test("buyers privately save and remove products, including out-of-stock items", async t => {
  const { account, request } = await openShop(t);
  const alice = await account("Alice"), bob = await account("Bob");
  const Product = mongoose.model("product");
  const product = await Product.create({ title: "Silk scarf", description: "Woven silk",
    price: { amount: 500 }, seller: new mongoose.Types.ObjectId(), variants: [{ stock: 0 }] });
  const route = "/api/wishlist/" + product.id;
  const get = async token => (await request(token, "GET", "/api/wishlist")).data.products;
  assert.equal((await request("", "GET", "/api/wishlist")).status, 401);
  assert.deepEqual(await get(alice), []);
  assert.equal((await request(alice, "PUT", "/api/wishlist/invalid")).status, 400);
  assert.equal((await request(alice, "PUT", "/api/wishlist/" + new mongoose.Types.ObjectId())).status, 404);
  const saves = await Promise.all([request(alice, "PUT", route), request(alice, "PUT", route)]);
  assert.deepEqual(saves.map(r => r.status), [204, 204]);
  const saved = await get(alice);
  assert.equal(saved.length, 1);
  assert.equal(saved[0]._id, product.id);
  assert.equal(saved[0].variants[0].stock, 0);
  assert.deepEqual(await get(bob), []);
  await request(bob, "DELETE", route);
  assert.equal((await get(alice)).length, 1);
  await request(alice, "DELETE", route);
  assert.deepEqual(await get(alice), []);
  await request(alice, "PUT", route);
  await Product.deleteOne({ _id: product._id });
  assert.deepEqual(await get(alice), []);
});
