import { Schema, model, models } from "mongoose";

const messageSchema = new Schema({
  conversationId: { type: Schema.Types.ObjectId, ref: "Conversation", required: true, index: true },
  senderId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  body: { type: String, required: true, trim: true, maxlength: 4000 }
}, { timestamps: true, versionKey: false });

messageSchema.index({ conversationId: 1, createdAt: 1 });

export const Message = models.Message || model("Message", messageSchema);
