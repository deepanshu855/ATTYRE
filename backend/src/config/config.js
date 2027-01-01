import dotenv from "dotenv";
dotenv.config();

if (!process.env.MONGO_URI) {
  const error = new Error("MONGO_URI is not defined in environment variables");
  throw error;
}

if (!process.env.JWT_SECRET) {
  const error = new Error("JWT_SECRET is not defined in environment variables");
  throw error;
}

if (!process.env.GOOGLE_CLIENT_ID) {
  const error = new Error(
    "GOOGLE_CLIENT_ID is not defined in environment variables",
  );
  throw error;
}

if (!process.env.GOOGLE_CLIENT_SECRET) {
  const error = new Error(
    "GOOGLE_CLIENT_SECRET is not defined in environment variables",
  );
  throw error;
}

if (!process.env.IMAGEKIT_PUBLIC_KEY) {
  const error = new Error(
    "IMAGEKIT_PUBLIC_KEY is not defined in environment variables",
  );
  throw error;
}

if (!process.env.IMAGEKIT_PRIVATE_KEY) {
  const error = new Error(
    "IMAGEKIT_PRIVATE_KEY is not defined in environment variables",
  );
  throw error;
}

if (!process.env.RAZORPAY_KEY_ID) {
  throw new Error("Razorpay id not defined in environmental variables");
}

if (!process.env.RAZORPAY_KEY_SECRET) {
  throw new Error("Razorpay secret is not defined in environmental variables");
}

const production = process.env.NODE_ENV === "production";
if (production && !process.env.RAZORPAY_WEBHOOK_SECRET) {
  throw new Error("Set RAZORPAY_WEBHOOK_SECRET for production webhook delivery");
}
const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port");
}
if (production && !process.env.APP_ORIGIN) {
  throw new Error("Set APP_ORIGIN to the public HTTPS storefront origin");
}
const origin = new URL(process.env.APP_ORIGIN || "http://localhost:5173");
if (!["https:", "http:"].includes(origin.protocol) || (production && origin.protocol !== "https:") ||
    origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash) {
  throw new Error("APP_ORIGIN must be an origin without a path, query or credentials; production requires HTTPS");
}
const callbackOrigin = process.env.APP_ORIGIN ? origin.origin : `http://localhost:${port}`;

export const config = {
  NODE_ENV: process.env.NODE_ENV,
  PORT: port,
  APP_ORIGIN: origin.origin,
  GOOGLE_CALLBACK_URL: callbackOrigin + "/api/auth/google/callback",
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  IMAGEKIT_PUBLIC_KEY: process.env.IMAGEKIT_PUBLIC_KEY,
  IMAGEKIT_PRIVATE_KEY: process.env.IMAGEKIT_PRIVATE_KEY,
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
};
