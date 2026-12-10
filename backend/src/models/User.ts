import { Schema, model, models } from "mongoose";

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254, index: true },
  passwordHash: { type: String, required: true, select: false },
  accountType: { type: String, enum: ["buyer", "creator"], default: "buyer", required: true },
  username: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 30 },
  bio: { type: String, trim: true, maxlength: 500, default: "" },
  avatarUrl: { type: String, trim: true, default: "" },
  verified: { type: Boolean, default: false },
  status: { type: String, enum: ["active", "suspended"], default: "active" }
}, { timestamps: true, versionKey: false });

export const User = models.User || model("User", userSchema);
