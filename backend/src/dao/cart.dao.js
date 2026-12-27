import cartModel from "../models/cart.model.js";

export async function getCartDetails(user, session = null) {
  const cart = await cartModel.findOne({ user }).session(session).populate({
    path: "items.product",
    transform: (product, id) => product ?? { _id: id, title: "Unavailable product" },
  }).lean();
  if (!cart) return { user, items: [], total: 0 };

  let total = 0;
  for (const item of cart.items) {
    const variant = item.product?.variants?.find(v => v._id.equals(item.variant));
    item.price = variant?.price ?? item.product?.price ?? item.price;
    total += (item.price?.amount ?? 0) * item.quantity;
  }
  return { ...cart, total };
}
