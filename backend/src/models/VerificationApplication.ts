import { Schema, model, models } from "mongoose";

const verificationApplicationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  creatorName: { type: String, required: true, trim: true, maxlength: 100 },
  reason: { type: String, required: true, trim: true, minlength: 80, maxlength: 1500 },
  portfolioLinks: [{ type: String, trim: true, maxlength: 500 }],
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", required: true, index: true },
  reviewNote: { type: String, trim: true, maxlength: 1000, default: "" },
  reviewedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  reviewedAt: { type: Date, default: null }
}, { timestamps: true, versionKey: false });

verificationApplicationSchema.index(
  { userId: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: "pending" } }
);
verificationApplicationSchema.index({ status: 1, createdAt: 1 });

export const VerificationApplication = models.VerificationApplication ||
  model("VerificationApplication", verificationApplicationSchema);
