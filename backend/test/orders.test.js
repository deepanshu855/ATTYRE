import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import mongoose from "mongoose";
import { openShop } from "./shop-fixture.js";

test("checkout, captured payment, inventory, recovery and private order history", async t => {
  const { account, request } = await openShop(t);
  const alice = await account("Alice", "seller"), bob = await account("Bob");
  const { razorpay } = await import("../src/services/payment.service.js");
  const orders = new Map();
  t.mock.method(razorpay.orders, "create", options => {
    const order = { ...options, id: "order_" + orders.size };
    orders.set(order.id, order);
    return order;
  });
  let paymentStatus = "authorized";
  function payment(orderId) {
    return { ...orders.get(orderId), order_id: orderId, id: "pay_" + orderId, status: paymentStatus };
  }
  t.mock.method(razorpay.payments, "fetch", id => payment(id.slice(4)));
  t.mock.method(razorpay.orders, "fetchPayments", id => ({ items: [payment(id)] }));
  t.mock.method(razorpay.payments, "fetchMultipleRefund", () => ({ items: [] }));
  const refund = t.mock.method(razorpay.payments, "refund", () => ({ status: "processed" }));
  const Product = mongoose.model("product");
  const product = await Product.create({
    title: "Linen shirt", description: "Long sleeve", seller: new mongoose.Types.ObjectId(),
    price: { amount: 100 }, variants: [{ stock: 2, price: { amount: 85 }, attributes: { Size: "M" } }, { stock: 3 }],
  });
  const [medium, large] = product.variants;
  const add = (token, variant, quantity) => request(token, "POST", `/api/cart/add/${product.id}/${variant.id}`, { quantity });
  const cart = async token => (await request(token, "GET", "/api/cart")).data.cart;
  const history = async token => (await request(token, "GET", "/api/orders")).data.orders;
  const shipping = { name: "Alice", email: "alice@example.test", phone: "+1 234 567 8901",
    street: "12 Station Road", city: "Pune", region: "Maharashtra", postalCode: "411001", country: "India" };
  const create = token => request(token, "POST", "/api/cart/payment/create/order", { shipping });
  const sign = (secret, data) => createHmac("sha256", secret).update(data).digest("hex");
  const verify = (token, id, signature) => request(token, "POST", "/api/cart/payment/verify/order", {
    razorpay_order_id: id, razorpay_payment_id: payment(id).id,
    razorpay_signature: signature ?? sign(process.env.RAZORPAY_KEY_SECRET, id + "|" + payment(id).id),
  });

  assert.equal((await create(alice)).status, 400);
  assert.equal((await add(alice, medium, 2)).status, 200);
  assert.equal((await add(alice, medium, 1)).status, 409);
  assert.equal((await request(alice, "POST", "/api/cart/payment/create/order", {})).status, 400);
  assert.equal(orders.size, 0);
  const first = (await create(alice)).data.order;
  assert.equal(first.amount, 17000);
  assert.equal((await verify(bob, first.id)).status, 404);
  assert.equal((await verify(alice, first.id, "invalid")).status, 400);
  assert.equal((await verify(alice, first.id)).data.status, "pending");
  assert.equal((await cart(alice)).items[0].quantity, 2);

  // A second buyer can start paying for the last size before the first capture.
  await add(bob, large, 1);
  await add(bob, medium, 1);
  const second = (await create(bob)).data.order;
  paymentStatus = "captured";
  const results = await Promise.all([verify(alice, first.id), verify(alice, first.id)]);
  assert.deepEqual(results.map(r => r.data.status), ["paid", "paid"]);
  assert.equal((await cart(alice)).items.length, 0);
  assert.equal((await Product.findById(product.id)).variants.id(medium.id).stock, 0);
  assert.equal((await add(alice, medium, 1)).status, 409);
  assert.equal((await history(alice))[0].shipping.street, shipping.street);
  assert.equal((await history(bob)).length, 1);
  assert.equal((await history(bob))[0].status, "pending");

  const event = { event: "payment.captured", payload: { payment: { entity: payment(second.id) } } };
  const webhook = await request("", "POST", "/api/orders/webhook", event, {
    "x-razorpay-signature": sign(process.env.RAZORPAY_WEBHOOK_SECRET, JSON.stringify(event)),
  });
  assert.equal(webhook.status, 200);
  assert.equal(refund.mock.callCount(), 1);
  assert.equal((await history(bob))[0].status, "refund_requested");
  assert.equal((await Product.findById(product.id)).variants.id(large.id).stock, 3);
  assert.equal((await cart(bob)).items.length, 2);

  await add(alice, large, 1);
  await create(alice);
  await add(alice, large, 1);
  const current = (await history(alice))[0];
  assert.equal((await request(bob, "POST", "/api/orders/" + current._id + "/check-payment")).status, 404);
  assert.equal((await request(alice, "POST", "/api/orders/" + current._id + "/check-payment")).data.status, "paid");
  assert.equal((await cart(alice)).items[0].quantity, 1);
  assert.equal((await Product.findById(product.id)).variants.id(large.id).stock, 2);
});
