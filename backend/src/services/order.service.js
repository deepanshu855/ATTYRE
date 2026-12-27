import mongoose from "mongoose";
import orderModel from "../models/order.model.js";
import productModel from "../models/product.model.js";
import cartModel from "../models/cart.model.js";
import { minorUnits, razorpay } from "./payment.service.js";

class StockUnavailable extends Error {}

async function fulfill(orderId, paymentId) {
  return mongoose.connection.transaction(async session => {
    const order = await orderModel.findById(orderId).session(session);
    if (order.status !== "pending") return order;

    const cart = await cartModel.findOne(order.cartId
      ? { _id: order.cartId, user: order.user }
      : { user: order.user }).session(session);
    for (const line of order.orders) {
      const result = await productModel.updateOne({
        _id: line.productId,
        variants: { $elemMatch: { _id: line.variantId, stock: { $gte: line.quantity } } },
      }, { $inc: { "variants.$.stock": -line.quantity } }, { session });
      if (!result.modifiedCount) throw new StockUnavailable();

      const item = line.cartItemId ? cart?.items.id(line.cartItemId) :
        cart?.items.find(i => i.product.equals(line.productId) && i.variant.equals(line.variantId));
      if (item) {
        if (item.quantity <= line.quantity) item.deleteOne();
        else item.quantity -= line.quantity;
      }
    }
    if (cart?.isModified()) await cart.save({ session });
    order.status = "paid";
    order.razorpay.paymentId = paymentId;
    return order.save({ session });
  });
}

// Request only the full original payment. On retry, first recover any refund
// accepted by the gateway before the previous response was persisted.
async function refundUnavailableOrder(order, payment) {
  if (order.status === "refund_pending" && payment.amount_refunded !== payment.amount) {
    const refunds = await razorpay.payments.fetchMultipleRefund(payment.id);
    const existing = refunds.items.find(refund => refund.amount === payment.amount && refund.status !== "failed");
    if (!existing) await razorpay.payments.refund(payment.id, { amount: payment.amount });
  }
  return (await orderModel.findOneAndUpdate(
    { _id: order._id, status: { $in: ["refund_pending", "refund_requested"] } },
    { $set: { status: payment.status === "refunded" ? "refunded" : "refund_requested" } },
    { returnDocument: "after" },
  )) ?? order;
}

export async function applyPayment(order, payment) {
  if (payment.order_id !== order.razorpay.orderId || payment.currency !== order.price.currency ||
      payment.amount !== minorUnits(order.price)) {
    throw Object.assign(new Error("Payment does not match this order."), { status: 409 });
  }
  if (order.status === "pending" && payment.status === "captured") {
    try {
      order = await fulfill(order._id, payment.id);
    } catch (error) {
      if (!(error instanceof StockUnavailable)) throw error;
      await orderModel.updateOne({ _id: order._id, status: "pending" }, {
        $set: { status: "refund_pending", "razorpay.paymentId": payment.id },
      });
      order = await orderModel.findById(order._id);
    }
  }
  if (["refund_pending", "refund_requested"].includes(order.status) && order.razorpay.paymentId === payment.id) {
    return refundUnavailableOrder(order, payment);
  }
  return order;
}
