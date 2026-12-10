import { Schema, model, models } from "mongoose";

const listingSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  kind: { type: String, enum: ["digital", "physical", "service"], required: true, index: true },
  category: { type: String, required: true, trim: true, maxlength: 60, index: true },
  price: { type: Number, required: true, min: 0 },
  currency: { type: String, required: true, uppercase: true, default: "USD", minlength: 3, maxlength: 3 },
  images: [{ type: String, trim: true }],
  sellerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  sellerName: { type: String, required: true, trim: true, maxlength: 80 },
  sellerSlug: { type: String, required: true, lowercase: true, trim: true },
  featured: { type: Boolean, default: false, index: true },
  spotlightUntil: { type: Date, default: null, index: true },
  spotlightLabel: { type: String, trim: true, maxlength: 40, default: "LIMITED DROP" },
  status: { type: String, enum: ["draft", "active", "paused", "sold"], default: "draft", index: true },
  tags: [{ type: String, trim: true, lowercase: true, maxlength: 24 }],
  publishedAt: { type: Date, default: null, index: true }
}, { timestamps: true, versionKey: false });

listingSchema.index({ title: "text", description: "text", tags: "text" });
listingSchema.index({ status: 1, publishedAt: -1 });
listingSchema.index({ category: 1, status: 1, publishedAt: -1 });

export const Listing = models.Listing || model("Listing", listingSchema);
