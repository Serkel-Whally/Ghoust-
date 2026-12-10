import { Schema, model, models } from "mongoose";

const spotlightCollectionSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 90 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, required: true, trim: true, maxlength: 600 },
  coverImage: { type: String, trim: true, default: "" },
  listingIds: [{ type: Schema.Types.ObjectId, ref: "Listing" }],
  status: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },
  publishedAt: { type: Date, default: null, index: true }
}, { timestamps: true, versionKey: false });

spotlightCollectionSchema.index({ status: 1, publishedAt: -1 });

export const SpotlightCollection = models.SpotlightCollection || model("SpotlightCollection", spotlightCollectionSchema);
