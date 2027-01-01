import mongoose from "mongoose";
import { config } from "./config.js";
import { migrateContactIndex } from "../models/user.model.js";

const connectDB = async () => {
  try {
    await mongoose.connect(config.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    await migrateContactIndex();
    console.log("MongoDB connected");
  } catch {
    console.error("MongoDB connection or index initialization failed.");
    process.exit(1);
  }
};

export default connectDB;
