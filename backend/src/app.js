import express from "express";
import errorHandler from "./middlewares/error.middleware.js";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import mongoose from "mongoose";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { config } from "./config/config.js";
import { fileURLToPath } from "node:url";
import path from "node:path";

const app = express();

import { paymentWebhook } from "./controllers/order.controller.js";

// Razorpay signs the original request body.
app.post("/api/orders/webhook", express.raw({ type: "application/json" }), paymentWebhook);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
if (config.NODE_ENV !== "production") {
  app.use(morgan("dev", { skip: req => req.path === "/api/auth/google/callback" }));
}
app.get("/api/health", (_req, res) => res.sendStatus(mongoose.connection.readyState === 1 ? 200 : 503));

// Google OAuth Strategy
app.use(passport.initialize());
passport.use(
  new GoogleStrategy(
    {
      clientID: config.GOOGLE_CLIENT_ID,
      clientSecret: config.GOOGLE_CLIENT_SECRET,
      callbackURL: config.GOOGLE_CALLBACK_URL,
    },
    (accessToken, refreshToken, profile, done) => {
      return done(null, profile);
    },
  ),
);

// Routes
import authRouter from "./routes/auth.routes.js";
import productRouter from "./routes/product.routes.js";
import wishlistRouter from "./routes/wishlist.routes.js";
import orderRouter from "./routes/order.routes.js";
import cartRouter from "./routes/cart.routes.js";

app.use("/api/auth", authRouter);
app.use("/api/products", productRouter);
app.use("/api/cart", cartRouter);
app.use("/api/orders", orderRouter);
app.use("/api/wishlist", wishlistRouter);
app.use("/api", (req, res) => res.status(404).json({ message: "API route not found." }));

if (config.NODE_ENV === "production") {
  const dist = fileURLToPath(new URL("../../frontend/dist/", import.meta.url));
  app.use(express.static(dist));
  app.get("/{*route}", (req, res, next) => {
    if (req.path.startsWith("/assets/") || path.extname(req.path) || !req.accepts("html")) return next();
    res.sendFile(path.join(dist, "index.html"));
  });
} else {
  app.get("/", (req, res) => res.send("Hello world"));
}

app.use(errorHandler);

export default app;
