import { Schema, model, models } from "mongoose";

const vaultItemSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  listingId: { type: Schema.Types.ObjectId, ref: "Listing", required: true, index: true }
}, { timestamps: true, versionKey: false });

vaultItemSchema.index({ userId: 1, listingId: 1 }, { unique: true });

export const VaultItem = models.VaultItem || model("VaultItem", vaultItemSchema);
