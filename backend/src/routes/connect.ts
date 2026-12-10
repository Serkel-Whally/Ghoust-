import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { authenticate } from "../middleware/authenticate";
import { Conversation } from "../models/Conversation";
import { Listing } from "../models/Listing";
import { Message } from "../models/Message";
import { User } from "../models/User";

const router = Router();
router.use(authenticate);

const idSchema = z.string().regex(/^[a-f\d]{24}$/i);

async function isParticipant(conversationId: string, userId: string) {
  return Conversation.findOne({
    _id: conversationId,
    $or: [{ buyerId: userId }, { creatorId: userId }]
  }).lean().exec();
}

// Start or retrieve a private conversation about an active listing.
router.post("/conversations", async (req, res, next) => {
  try {
    const parsed = z.object({ listingId: idSchema }).safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "A valid listing is required." }); return; }
    const listing = await Listing.findOne({ _id: parsed.data.listingId, status: "active" }).select("sellerId").lean().exec() as unknown as { sellerId: string } | null;
    if (!listing) { res.status(404).json({ error: "This listing is unavailable." }); return; }
    if (String(listing.sellerId) === req.userId) { res.status(400).json({ error: "You cannot message yourself about your own listing." }); return; }
    const creatorExists = await User.exists({ _id: listing.sellerId, accountType: "creator", status: "active" });
    if (!creatorExists) { res.status(404).json({ error: "The creator is unavailable." }); return; }
    const conversation = await Conversation.findOneAndUpdate(
      { listingId: parsed.data.listingId, buyerId: req.userId, creatorId: listing.sellerId },
      { $setOnInsert: { listingId: parsed.data.listingId, buyerId: req.userId, creatorId: listing.sellerId, lastMessageAt: new Date() } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean().exec();
    res.status(200).json({ conversation });
  } catch (error) { next(error); }
});

// List only conversations belonging to the signed-in participant.
router.get("/conversations", async (req, res, next) => {
  try {
    const conversations = await Conversation.find({ $or: [{ buyerId: req.userId }, { creatorId: req.userId }] })
      .sort({ lastMessageAt: -1 }).limit(100)
      .populate("listingId", "title slug images price currency status")
      .populate("buyerId", "name username avatarUrl")
      .populate("creatorId", "name username avatarUrl verified")
      .lean().exec();
    res.json({ conversations });
  } catch (error) { next(error); }
});

// Read messages only when the requester belongs to the conversation.
router.get("/conversations/:conversationId/messages", async (req, res, next) => {
  try {
    if (!idSchema.safeParse(req.params.conversationId).success) { res.status(400).json({ error: "Invalid conversation." }); return; }
    const conversation = await isParticipant(req.params.conversationId, req.userId!);
    if (!conversation) { res.status(404).json({ error: "Conversation not found." }); return; }
    const parsed = z.object({ before: z.string().datetime().optional(), limit: z.coerce.number().int().min(1).max(100).default(50) }).safeParse(req.query);
    if (!parsed.success) { res.status(400).json({ error: "Invalid message pagination." }); return; }
    const filter: Record<string, unknown> = { conversationId: new mongoose.Types.ObjectId(req.params.conversationId) };
    if (parsed.data.before) filter.createdAt = { $lt: new Date(parsed.data.before) };
    const messages = await Message.find(filter).sort({ createdAt: -1 }).limit(parsed.data.limit).lean().exec();
    res.json({ messages: messages.reverse() });
  } catch (error) { next(error); }
});

// Send a message as the authenticated participant.
router.post("/conversations/:conversationId/messages", async (req, res, next) => {
  try {
    if (!idSchema.safeParse(req.params.conversationId).success) { res.status(400).json({ error: "Invalid conversation." }); return; }
    const parsed = z.object({ body: z.string().trim().min(1).max(4000) }).safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Messages must contain 1–4,000 characters." }); return; }
    const conversation = await isParticipant(req.params.conversationId, req.userId!);
    if (!conversation) { res.status(404).json({ error: "Conversation not found." }); return; }
    const message = await Message.create({ conversationId: req.params.conversationId, senderId: req.userId, body: parsed.data.body });
    await Conversation.updateOne({ _id: req.params.conversationId }, { $set: { lastMessageAt: message.createdAt } });
    res.status(201).json({ message });
  } catch (error) { next(error); }
});

export default router;
