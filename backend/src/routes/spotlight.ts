import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/authenticate";
import { Listing } from "../models/Listing";
import { User } from "../models/User";
import { SpotlightCollection } from "../models/SpotlightCollection";

const router = Router();

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const allowed = (process.env.ADMIN_EMAILS || "").split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
    if (!allowed.length) { res.status(503).json({ error: "Spotlight management is not configured." }); return; }
    const user = await User.findOne({ _id: req.userId, status: "active" }).select("email").lean().exec() as { email?: string } | null;
    if (!user?.email || !allowed.includes(user.email.toLowerCase())) { res.status(403).json({ error: "Administrator access required." }); return; }
    next();
  } catch (error) { next(error); }
}

const objectId = z.string().regex(/^[a-f\\d]{24}$/i);
const collectionSchema = z.object({
  title: z.string().trim().min(3).max(90),
  description: z.string().trim().min(20).max(600),
  coverImage: z.string().url().max(1000).optional().or(z.literal("")),
  listingIds: z.array(objectId).min(1).max(30),
  status: z.enum(["draft", "published"]).default("draft")
});

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
}

// Public editorial feed: every card is backed by a real listing or creator record.
router.get("/", async (_req, res, next) => {
  try {
    const now = new Date();
    const [featured, drops, collections, creators] = await Promise.all([
      Listing.find({ status: "active", featured: true }).sort({ publishedAt: -1 }).limit(8).populate("sellerId", "verified").lean(),
      Listing.find({ status: "active", spotlightUntil: { $gt: now } }).sort({ spotlightUntil: 1 }).limit(8).populate("sellerId", "verified").lean(),
      SpotlightCollection.find({ status: "published" }).sort({ publishedAt: -1 }).limit(8)
        .populate({ path: "listingIds", match: { status: "active" }, select: "title slug price currency images category kind sellerName sellerId featured", populate: { path: "sellerId", select: "verified" } }).lean(),
      User.find({ accountType: "creator", status: "active", verified: true }).select("name username bio avatarUrl verified").sort({ createdAt: -1 }).limit(8).lean()
    ]);
    res.json({
      featured,
      drops,
      collections: collections.map((collection: any) => ({ ...collection, listingIds: (collection.listingIds || []).filter(Boolean) })),
      creators
    });
  } catch (error) { next(error); }
});

// All editorial controls are restricted to the configured ADMIN_EMAILS allowlist.
router.patch("/listings/:listingId", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const id = objectId.safeParse(req.params.listingId);
    const parsed = z.object({
      featured: z.boolean().optional(),
      spotlightUntil: z.coerce.date().nullable().optional(),
      spotlightLabel: z.string().trim().max(40).optional()
    }).refine(value => Object.keys(value).length > 0).safeParse(req.body);
    if (!id.success || !parsed.success) { res.status(400).json({ error: "Provide valid Spotlight listing fields." }); return; }
    const update: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.featured === true) update.publishedAt = new Date();
    const item = await Listing.findByIdAndUpdate(id.data, { $set: update }, { new: true, runValidators: true }).lean();
    if (!item) { res.status(404).json({ error: "Listing not found." }); return; }
    res.json({ item });
  } catch (error) { next(error); }
});

router.post("/collections", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const parsed = collectionSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Check the collection details.", details: parsed.error.flatten() }); return; }
    const validCount = await Listing.countDocuments({ _id: { $in: parsed.data.listingIds }, status: "active" });
    if (validCount !== new Set(parsed.data.listingIds).size) { res.status(400).json({ error: "Every collection item must be a unique, active listing." }); return; }
    const base = slugify(parsed.data.title) || "collection";
    const slug = `${base}-${Date.now().toString(36)}`;
    const collection = await SpotlightCollection.create({
      ...parsed.data, slug, publishedAt: parsed.data.status === "published" ? new Date() : null
    });
    res.status(201).json({ collection });
  } catch (error) { next(error); }
});

export default router;
