import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { Listing } from "../models/Listing";
import { User } from "../models/User";
import { SpotlightDrop } from "../models/SpotlightDrop";
import { authenticate } from "../middleware/authenticate";

const router = Router();
router.use("/admin", authenticate);

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const allowed = (process.env.ADMIN_EMAILS || "").split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
    if (!allowed.length) { res.status(503).json({ error: "Spotlight administration is not configured." }); return; }
    const user = await User.findOne({ _id: req.userId, status: "active" }).select("email").lean().exec() as unknown as { email?: string } | null;
    if (!user?.email || !allowed.includes(user.email.toLowerCase())) { res.status(403).json({ error: "Administrator access required." }); return; }
    next();
  } catch (error) { next(error); }
}

router.get("/", async (_req, res, next) => {
  try {
    const now = new Date();
    const [featuredListings, verifiedCreators, drops] = await Promise.all([
      Listing.find({ status: "active", featured: true }).sort({ publishedAt: -1 }).limit(8).populate("sellerId", "verified username avatarUrl").lean().exec(),
      User.find({ accountType: "creator", verified: true, status: "active" }).select("name username bio avatarUrl verified").sort({ updatedAt: -1 }).limit(8).lean().exec(),
      SpotlightDrop.find({ active: true, endsAt: { $gt: now } }).sort({ startsAt: 1 }).limit(12)
        .populate({ path: "listingId", match: { status: "active" }, select: "title slug description kind category price currency images sellerName sellerSlug sellerId featured", populate: { path: "sellerId", select: "verified username avatarUrl" } })
        .lean().exec()
    ]);
    const validDrops = drops.filter((drop: any) => drop.listingId);
    res.json({
      featuredListings,
      verifiedCreators,
      liveDrops: validDrops.filter((drop: any) => new Date(drop.startsAt) <= now),
      upcomingDrops: validDrops.filter((drop: any) => new Date(drop.startsAt) > now)
    });
  } catch (error) { next(error); }
});

router.get("/admin/listings", requireAdmin, async (_req, res, next) => {
  try {
    const listings = await Listing.find({ status: "active" }).select("title slug category kind price currency images sellerName featured publishedAt")
      .sort({ featured: -1, publishedAt: -1 }).limit(100).lean().exec();
    res.json({ listings });
  } catch (error) { next(error); }
});

router.patch("/admin/listings/:listingId/feature", requireAdmin, async (req, res, next) => {
  try {
    const id = z.string().regex(/^[a-f\d]{24}$/i).safeParse(req.params.listingId);
    const body = z.object({ featured: z.boolean() }).safeParse(req.body);
    if (!id.success || !body.success) { res.status(400).json({ error: "Invalid Spotlight update." }); return; }
    const listing = await Listing.findOneAndUpdate({ _id: id.data, status: "active" }, { $set: { featured: body.data.featured } }, { new: true }).lean().exec();
    if (!listing) { res.status(404).json({ error: "Active listing not found." }); return; }
    res.json({ listing });
  } catch (error) { next(error); }
});

router.get("/admin/drops", requireAdmin, async (_req, res, next) => {
  try {
    const drops = await SpotlightDrop.find().sort({ startsAt: -1 })
      .populate({ path: "listingId", select: "title slug status images sellerName" }).lean().exec();
    res.json({ drops });
  } catch (error) { next(error); }
});

router.post("/admin/drops", requireAdmin, async (req, res, next) => {
  try {
    const parsed = z.object({
      title: z.string().trim().min(4).max(100),
      description: z.string().trim().min(20).max(600),
      listingId: z.string().regex(/^[a-f\d]{24}$/i),
      startsAt: z.string().datetime(),
      endsAt: z.string().datetime()
    }).safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Check the drop details and try again.", details: parsed.error.flatten() }); return; }
    const startsAt = new Date(parsed.data.startsAt);
    const endsAt = new Date(parsed.data.endsAt);
    if (endsAt <= startsAt) { res.status(400).json({ error: "The drop end must be after its start." }); return; }
    const listing = await Listing.findOne({ _id: parsed.data.listingId, status: "active" }).select("_id").lean().exec();
    if (!listing) { res.status(404).json({ error: "Choose an active listing for this drop." }); return; }
    const drop = await SpotlightDrop.create({ ...parsed.data, startsAt, endsAt, createdBy: req.userId });
    res.status(201).json({ drop });
  } catch (error) { next(error); }
});

router.patch("/admin/drops/:dropId", requireAdmin, async (req, res, next) => {
  try {
    const id = z.string().regex(/^[a-f\d]{24}$/i).safeParse(req.params.dropId);
    const body = z.object({ active: z.boolean() }).safeParse(req.body);
    if (!id.success || !body.success) { res.status(400).json({ error: "Invalid drop update." }); return; }
    const drop = await SpotlightDrop.findByIdAndUpdate(id.data, { $set: { active: body.data.active } }, { new: true }).lean().exec();
    if (!drop) { res.status(404).json({ error: "Spotlight drop not found." }); return; }
    res.json({ drop });
  } catch (error) { next(error); }
});

export default router;
