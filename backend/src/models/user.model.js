import mongoose from "mongoose";
import bcrypt from "bcrypt";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    contact: {
      type: String,
      required: false,
      trim: true,
    },
    password: {
      type: String,
      required: function () {
        return !this.googleId; // Password is required only if googleId is not present
      },
      minlength: 6,
    },
    role: {
      type: String,
      enum: ["buyer", "seller"],
      default: "buyer",
    },
    wishlist: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "product" }], select: false },
    googleId: {
      type: String,
      required: false,
    },
  },
  { timestamps: true },
);

const contactIndex = {
  name: "unique_contact_when_present",
  unique: true,
  partialFilterExpression: { contact: { $type: "string" } },
};
userSchema.index({ contact: 1 }, contactIndex);

// Create the replacement before retiring the old index so supplied numbers
// stay unique throughout an upgrade. Leave unrelated indexes untouched.
export async function migrateContactIndex() {
  const collection = userModel.collection;
  await collection.createIndex({ contact: 1 }, contactIndex);
  const indexes = await collection.indexes();
  const legacy = indexes.find(index => index.name === "contact_1" && index.unique &&
    index.key.contact === 1 && Object.keys(index.key).length === 1 && !index.partialFilterExpression);
  if (legacy) {
    try {
      await collection.dropIndex(legacy.name);
    } catch (error) {
      if (error.code !== 27) throw error; // Another instance already dropped it.
    }
  }
}

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const userModel = mongoose.model("user", userSchema);

export default userModel;
