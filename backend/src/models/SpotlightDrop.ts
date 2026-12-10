import { Schema, model, models } from "mongoose";

const spotlightDropSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, required: true, trim: true, maxlength: 600 },
  listingId: { type: Schema.Types.ObjectId, ref: "Listing", required: true, index: true },
  startsAt: { type: Date, required: true, index: true },
  endsAt: { type: Date, required: true, index: true },
  active: { type: Boolean, default: true, index: true },
  createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true, versionKey: false });

spotlightDropSchema.index({ active: 1, startsAt: 1, endsAt: 1 });

export const SpotlightDrop = models.SpotlightDrop || model("SpotlightDrop", spotlightDropSchema);
