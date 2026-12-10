import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/authenticate";
import { Listing } from "../models/Listing";
import { User } from "../models/User";
import { SpotlightCollection } from "../models/SpotlightCollection";
import { SpotlightDrop } from "../models/SpotlightDrop";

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

const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const collectionSchema = z.object({
  title: z.string().trim().min(3).max(90),
  description: z.string().trim().min(20).max(600),
  coverImage: z.string().url().max(1000).optional().or(z.literal("")),
  listingIds: z.array(objectId).min(1).max(30),
  status: z.enum(["draft", "published"]).default("draft")
});
const dropSchema = z.object({
  title: z.string().trim().min(4).max(100),
  description: z.string().trim().min(20).max(600),
  listingId: objectId,
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date()
}).refine(value => value.endsAt > value.startsAt, { message: "The drop end must be after its start.", path: ["endsAt"] });

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
}

// Public editorial feed. Each featured card is backed by a real marketplace record.
router.get("/", async (_req, res, next) => {
  try {
    const now = new Date();
    const [featured, dropRecords, collections, creators] = await Promise.all([
      Listing.find({ status: "active", featured: true }).sort({ publishedAt: -1 }).limit(8).populate("sellerId", "verified").lean(),
      SpotlightDrop.find({ active: true, startsAt: { $lte: now }, endsAt: { $gt: now } }).sort({ endsAt: 1 }).limit(8)
        .populate({ path: "listingId", match: { status: "active" }, select: "title slug description price currency images category kind sellerName sellerId", populate: { path: "sellerId", select: "verified" } }).lean(),
      SpotlightCollection.find({ status: "published" }).sort({ publishedAt: -1 }).limit(8)
        .populate({ path: "listingIds", match: { status: "active" }, select: "title slug price currency images category kind sellerName sellerId featured", populate: { path: "sellerId", select: "verified" } }).lean(),
      User.find({ accountType: "creator", status: "active", verified: true }).select("name username bio avatarUrl verified").sort({ createdAt: -1 }).limit(8).lean()
    ]);
    const drops = dropRecords.filter((drop: any) => drop.listingId).map((drop: any) => ({
      ...drop.listingId, spotlightLabel: drop.title, spotlightDescription: drop.description,
      spotlightStartsAt: drop.startsAt, spotlightUntil: drop.endsAt, dropId: drop._id
    }));
    res.json({
      featured, drops,
      collections: collections.map((collection: any) => ({ ...collection, listingIds: (collection.listingIds || []).filter(Boolean) })),
      creators
    });
  } catch (error) { next(error); }
});

// Administrator-only controls share the ADMIN_EMAILS allowlist with Ghoust Verified.
router.get("/admin/listings", authenticate, requireAdmin, async (_req, res, next) => {
  try {
    const listings = await Listing.find({ status: "active" }).sort({ updatedAt: -1 }).limit(100).lean();
    res.json({ listings });
  } catch (error) { next(error); }
});

router.patch("/admin/listings/:listingId/feature", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const id = objectId.safeParse(req.params.listingId);
    const parsed = z.object({ featured: z.boolean() }).safeParse(req.body);
    if (!id.success || !parsed.success) { res.status(400).json({ error: "Provide a valid feature selection." }); return; }
    const item = await Listing.findOneAndUpdate({ _id: id.data, status: "active" }, { $set: { featured: parsed.data.featured } }, { new: true, runValidators: true }).lean();
    if (!item) { res.status(404).json({ error: "Active listing not found." }); return; }
    res.json({ item });
  } catch (error) { next(error); }
});

router.get("/admin/drops", authenticate, requireAdmin, async (_req, res, next) => {
  try {
    const drops = await SpotlightDrop.find().sort({ startsAt: -1 }).limit(100)
      .populate("listingId", "title slug").lean();
    res.json({ drops });
  } catch (error) { next(error); }
});

router.post("/admin/drops", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const parsed = dropSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Check the drop details and schedule.", details: parsed.error.flatten() }); return; }
    const listing = await Listing.findOne({ _id: parsed.data.listingId, status: "active" }).select("_id").lean();
    if (!listing) { res.status(404).json({ error: "Choose an active listing for this drop." }); return; }
    const drop = await SpotlightDrop.create({ ...parsed.data, createdBy: req.userId });
    res.status(201).json({ drop });
  } catch (error) { next(error); }
});

router.patch("/admin/drops/:dropId", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const id = objectId.safeParse(req.params.dropId);
    const parsed = z.object({ active: z.boolean() }).safeParse(req.body);
    if (!id.success || !parsed.success) { res.status(400).json({ error: "Provide a valid drop status." }); return; }
    const drop = await SpotlightDrop.findByIdAndUpdate(id.data, { $set: { active: parsed.data.active } }, { new: true, runValidators: true }).populate("listingId", "title slug").lean();
    if (!drop) { res.status(404).json({ error: "Drop not found." }); return; }
    res.json({ drop });
  } catch (error) { next(error); }
});


router.get("/collections/:slug", async (req, res, next) => {
  try {
    const collection = await SpotlightCollection.findOne({ slug: req.params.slug, status: "published" })
      .populate({ path: "listingIds", match: { status: "active" }, select: "title slug description price currency images category kind sellerName sellerId", populate: { path: "sellerId", select: "verified" } }).lean() as any;
    if (!collection) { res.status(404).json({ error: "Collection not found." }); return; }
    collection.listingIds = (collection.listingIds || []).filter(Boolean);
    res.json({ collection });
  } catch (error) { next(error); }
});

router.get("/admin/collections", authenticate, requireAdmin, async (_req, res, next) => {
  try {
    const collections = await SpotlightCollection.find().sort({ updatedAt: -1 }).limit(100)
      .populate({ path: "listingIds", select: "title slug status" }).lean();
    res.json({ collections });
  } catch (error) { next(error); }
});

router.patch("/admin/collections/:collectionId", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const id = objectId.safeParse(req.params.collectionId);
    const parsed = z.object({ status: z.enum(["draft", "published", "archived"]) }).safeParse(req.body);
    if (!id.success || !parsed.success) { res.status(400).json({ error: "Provide a valid collection status." }); return; }
    const update: Record<string, unknown> = { status: parsed.data.status };
    if (parsed.data.status === "published") update.publishedAt = new Date();
    const collection = await SpotlightCollection.findByIdAndUpdate(id.data, { $set: update }, { new: true, runValidators: true }).lean();
    if (!collection) { res.status(404).json({ error: "Collection not found." }); return; }
    res.json({ collection });
  } catch (error) { next(error); }
});

router.post("/collections", authenticate, requireAdmin, async (req, res, next) => {
  try {
    const parsed = collectionSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Check the collection details.", details: parsed.error.flatten() }); return; }
    const validCount = await Listing.countDocuments({ _id: { $in: parsed.data.listingIds }, status: "active" });
    if (validCount !== new Set(parsed.data.listingIds).size) { res.status(400).json({ error: "Every collection item must be a unique, active listing." }); return; }
    const slug = `${slugify(parsed.data.title) || "collection"}-${Date.now().toString(36)}`;
    const collection = await SpotlightCollection.create({ ...parsed.data, slug, publishedAt: parsed.data.status === "published" ? new Date() : null });
    res.status(201).json({ collection });
  } catch (error) { next(error); }
});

export default router;
