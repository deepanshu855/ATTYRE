import mongoose from "mongoose";
import priceSchema from "./price.schema.js";

const orderSchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ["pending", "failed", "paid", "refund_pending", "refund_requested", "refunded"],
    default: "pending",
  },
  price: {
    type: priceSchema,
    required: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user",
    required: true,
  },
  shipping: {
    name: String, email: String, phone: String, street: String,
    city: String, region: String, postalCode: String, country: String,
  },
  cartId: mongoose.Schema.Types.ObjectId,
  razorpay: {
    orderId: String,
    paymentId: String,
    signature: String,
  },
  orders: [
    {
      cartItemId: mongoose.Schema.Types.ObjectId,
      attributes: { type: Map, of: String },
      title: String,
      productId: mongoose.Schema.Types.ObjectId,
      variantId: mongoose.Schema.Types.ObjectId,
      quantity: Number,
      images: [{ url: String }],
      description: String,
      price: priceSchema,
    },
  ],
}, { timestamps: true });

const orderModel = mongoose.model("order", orderSchema);
export default orderModel;
