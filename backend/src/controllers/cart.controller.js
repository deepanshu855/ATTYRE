import cartModel from "../models/cart.model.js";
import productModel from "../models/product.model.js";
import { getCartDetails } from "../dao/cart.dao.js";

async function changeQuantity(req, res, delta, allowInsert = false) {
  const { productId, variantId } = req.params;
  const user = req.user.id;
  const line = { product: productId, variant: variantId };
  const product = await productModel.findById(productId);
  const variant = product?.variants.id(variantId);
  if (delta > 0 && !variant) {
    return res.status(404).json({ message: "This product option is no longer available." });
  }
  if (delta > 0 && delta > variant.stock) {
    return res.status(409).json({ message: variant.stock ? "Insufficient stock." : "Out of stock." });
  }

  // Existing accounts can have a cart with a generated ID. New carts use the buyer ID
  // so two simultaneous first additions both update the same cart.
  let cart = await cartModel.findOne({ user }).select("_id");
  if (!cart && allowInsert) {
    cart = await cartModel.findOneAndUpdate({ _id: user }, { $setOnInsert: { user } }, { upsert: true, returnDocument: "after" });
  }
  if (!cart) return res.status(404).json({ message: "Cart not found." });

  let updated;
  if (allowInsert) {
    updated = await cartModel.findOneAndUpdate(
      { _id: cart._id, items: { $not: { $elemMatch: line } } },
      { $push: { items: { ...line, quantity: delta, price: variant.price ?? product.price } } },
      { returnDocument: "after" },
    );
  }
  if (!updated) {
    const quantity = delta > 0 ? { $lte: variant.stock - delta } : { $gt: 1 };
    updated = await cartModel.findOneAndUpdate(
      { _id: cart._id, items: { $elemMatch: { ...line, quantity } } },
      { $inc: { "items.$.quantity": delta } }, { returnDocument: "after" },
    );
  }
  if (!updated) return res.status(409).json({ message: "Quantity unavailable. Refresh your cart." });
  await updated.populate("items.product");
  res.json({ success: true, cart: updated });
}

export const addItemToCart = (req, res) => changeQuantity(req, res, Number(req.body?.quantity ?? 1), true);
export const incrementCartQuantity = (req, res) => changeQuantity(req, res, 1);
export const decrementCartQuantity = (req, res) => changeQuantity(req, res, -1);

export async function getCart(req, res) {
  res.json({ success: true, cart: await getCartDetails(req.user.id) });
}

export async function deleteItemInCart(req, res) {
  const { productId, variantId } = req.params;
  const cart = await cartModel.findOneAndUpdate(
    { user: req.user.id },
    { $pull: { items: { product: productId, variant: variantId } } },
    { returnDocument: "after" },
  ).populate("items.product");
  res.json({ success: true, cart });
}
