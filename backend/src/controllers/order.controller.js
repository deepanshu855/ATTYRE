import mongoose from "mongoose";
import { validatePaymentVerification, validateWebhookSignature } from "razorpay/dist/utils/razorpay-utils.js";
import { config } from "../config/config.js";
import { getCartDetails } from "../dao/cart.dao.js";
import orderModel from "../models/order.model.js";
import { minorUnits, razorpay } from "../services/payment.service.js";
import { applyPayment } from "../services/order.service.js";

export async function createCartOrder(req, res) {
  const cart = await mongoose.connection.transaction(session => getCartDetails(req.user.id, session));
  if (!cart.items.length) return res.status(400).json({ message: "Your cart is empty." });

  const lines = [];
  for (const item of cart.items) {
    const variant = item.product?.variants?.find(v => v._id.equals(item.variant));
    if (!variant || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || variant.stock < item.quantity) {
      return res.status(409).json({ message: `Stock changed for ${item.product.title}. Please update your cart.` });
    }
    lines.push({
      cartItemId: item._id, productId: item.product._id, variantId: variant._id,
      title: item.product.title, description: item.product.description, attributes: variant.attributes,
      quantity: item.quantity, price: item.price,
      images: variant.images?.length ? variant.images : item.product.images,
    });
  }
  const currency = lines[0].price.currency;
  if (lines.some(line => line.price.currency !== currency)) {
    return res.status(400).json({ message: "Check out items in one currency at a time." });
  }
  const price = { currency, amount: cart.total };
  const order = await razorpay.orders.create({ currency, amount: minorUnits(price) });
  await orderModel.create({
    user: req.user.id, cartId: cart._id, shipping: req.body.shipping,
    price, orders: lines, razorpay: { orderId: order.id },
  });
  res.json({ success: true, order, keyId: config.RAZORPAY_KEY_ID });
}

export async function listOrders(req, res) {
  const orders = await orderModel.find({ user: req.user.id })
    .select("status price orders shipping createdAt").sort({ _id: -1 }).lean();
  res.json({ orders });
}

async function paymentResult(res, order) {
  const cart = order.status === "paid" ? await getCartDetails(order.user) : undefined;
  res.json({ success: order.status === "paid", status: order.status, order: order.orders, cart });
}

export async function verifyOrder(req, res) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body ?? {};
  if (![razorpay_order_id, razorpay_payment_id, razorpay_signature].every(v => typeof v === "string" && v.length)) {
    return res.status(400).json({ message: "Incomplete payment confirmation." });
  }
  const order = await orderModel.findOne({ user: req.user.id, "razorpay.orderId": razorpay_order_id });
  if (!order) return res.status(404).json({ message: "Order not found." });
  if (!validatePaymentVerification({ order_id: order.razorpay.orderId, payment_id: razorpay_payment_id },
      razorpay_signature, config.RAZORPAY_KEY_SECRET)) {
    return res.status(400).json({ message: "Payment verification failed." });
  }
  if (order.status === "paid" && order.razorpay.paymentId === razorpay_payment_id) return paymentResult(res, order);
  const payment = await razorpay.payments.fetch(razorpay_payment_id);
  return paymentResult(res, await applyPayment(order, payment));
}

export async function checkPayment(req, res) {
  const order = mongoose.isObjectIdOrHexString(req.params.id) &&
    await orderModel.findOne({ _id: req.params.id, user: req.user.id });
  if (!order) return res.status(404).json({ message: "Order not found." });
  if (["pending", "refund_pending", "refund_requested"].includes(order.status)) {
    const { items } = await razorpay.orders.fetchPayments(order.razorpay.orderId);
    const payment = items.find(p => ["captured", "refunded"].includes(p.status));
    if (payment) return paymentResult(res, await applyPayment(order, payment));
  }
  return paymentResult(res, order);
}

export async function paymentWebhook(req, res) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.get("x-razorpay-signature");
  if (!secret || !signature || !Buffer.isBuffer(req.body) ||
      !validateWebhookSignature(req.body.toString(), signature, secret)) return res.sendStatus(403);
  const event = JSON.parse(req.body.toString());
  if (event.event === "payment.captured") {
    const payment = event.payload.payment.entity;
    const order = await orderModel.findOne({ "razorpay.orderId": payment.order_id });
    if (order) await applyPayment(order, payment);
  }
  res.sendStatus(200);
}
