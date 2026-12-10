import { Schema, model, models } from "mongoose";

const conversationSchema = new Schema({
  listingId: { type: Schema.Types.ObjectId, ref: "Listing", required: true, index: true },
  buyerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  creatorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  lastMessageAt: { type: Date, default: Date.now, index: true }
}, { timestamps: true, versionKey: false });

conversationSchema.index({ listingId: 1, buyerId: 1, creatorId: 1 }, { unique: true });
conversationSchema.index({ buyerId: 1, lastMessageAt: -1 });
conversationSchema.index({ creatorId: 1, lastMessageAt: -1 });

export const Conversation = models.Conversation || model("Conversation", conversationSchema);
