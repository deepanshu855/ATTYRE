import { Router } from "express";
import mongoose from "mongoose";
import { authenticateUser } from "../middlewares/auth.middleware.js";
import userModel from "../models/user.model.js";
import productModel from "../models/product.model.js";

const wishlistRouter = Router();
wishlistRouter.use(authenticateUser);

wishlistRouter.get("/", async (req, res) => {
  const user = await userModel.findById(req.user.id).select("wishlist").populate({
    path: "wishlist", select: "title images price variants.stock",
  }).lean();
  res.json({ products: (user.wishlist ?? []).reverse() });
});

wishlistRouter.param("productId", (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) return res.status(400).json({ message: "Invalid product ID." });
  next();
});

wishlistRouter.put("/:productId", async (req, res) => {
  const { productId } = req.params;
  if (!await productModel.exists({ _id: productId })) return res.status(404).json({ message: "Product is no longer available." });
  await userModel.updateOne({ _id: req.user.id }, { $addToSet: { wishlist: productId } });
  res.sendStatus(204);
});

wishlistRouter.delete("/:productId", async (req, res) => {
  await userModel.updateOne({ _id: req.user.id }, { $pull: { wishlist: req.params.productId } });
  res.sendStatus(204);
});

export default wishlistRouter;
