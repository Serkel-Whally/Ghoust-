import { Router } from "express";
import { z } from "zod";
import { Listing } from "../models/Listing";
import { User } from "../models/User";
import { authenticate } from "../middleware/authenticate";

const router = Router();

const querySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
  kind: z.enum(["digital", "physical", "service"]).optional(),
  sort: z.enum(["newest", "price_asc", "price_desc"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(40).default(12)
});


const createSchema = z.object({
  title: z.string().trim().min(4).max(120),
  description: z.string().trim().min(20).max(5000),
  kind: z.enum(["digital", "physical", "service"]),
  category: z.string().trim().min(2).max(60),
  price: z.number().finite().min(0).max(100000000),
  currency: z.string().trim().length(3).default("USD"),
  images: z.array(z.string().url()).max(6).default([]),
  tags: z.array(z.string().trim().min(1).max(24)).max(10).default([])
});

function makeSlug(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);
}

router.get("/mine", authenticate, async (req, res, next) => {
  try {
    const items = await Listing.find({ sellerId: req.userId }).sort({ updatedAt: -1 }).lean();
    res.json({ items });
  } catch (error) { next(error); }
});

router.post("/", authenticate, async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Check the listing details and try again.", details: parsed.error.flatten() });
      return;
    }
    const user = await User.findById(req.userId).select("name username accountType status").lean().exec() as { _id: unknown; name: string; username: string; accountType: string; status: string } | null;
    if (!user || user.status !== "active") { res.status(403).json({ error: "This account cannot publish listings." }); return; }
    if (user.accountType !== "creator") { res.status(403).json({ error: "Creator access is required to publish a listing." }); return; }
    const base = makeSlug(parsed.data.title) || "listing";
    const slug = `${base}-${String(req.userId).slice(-6)}-${Date.now().toString(36)}`;
    const item = await Listing.create({
      ...parsed.data,
      slug,
      sellerId: user._id,
      sellerName: user.name,
      sellerSlug: user.username,
      status: "active",
      publishedAt: new Date()
    });
    res.status(201).json({ item });
  } catch (error) { next(error); }
});

router.get("/", async (req, res, next) => {
  try {
    const parsed = querySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid discovery filters", details: parsed.error.flatten() });
      return;
    }
    const { q, category, kind, sort, page, limit } = parsed.data;
    const filter: Record<string, unknown> = { status: "active" };
    if (category) filter.category = category;
    if (kind) filter.kind = kind;
    if (q) filter.$text = { $search: q };
    const sortOption: Record<string, 1 | -1> = sort === "price_asc" ? { price: 1 } :
      sort === "price_desc" ? { price: -1 } : { publishedAt: -1, createdAt: -1 };
    const [items, total] = await Promise.all([
      Listing.find(filter).select("-__v").populate("sellerId", "verified").sort(sortOption).skip((page - 1) * limit).limit(limit).lean(),
      Listing.countDocuments(filter)
    ]);
    res.json({ items, pagination: { page, limit, total, pages: Math.ceil(total / limit), hasMore: page * limit < total } });
  } catch (error) { next(error); }
});

router.get("/categories", async (_req, res, next) => {
  try {
    const categories = await Listing.distinct("category", { status: "active" });
    res.json({ categories: categories.sort((a: string, b: string) => a.localeCompare(b)) });
  } catch (error) { next(error); }
});

router.get("/:slug", async (req, res, next) => {
  try {
    const slug = z.string().trim().min(1).max(140).safeParse(req.params.slug);
    if (!slug.success) { res.status(400).json({ error: "Invalid listing slug" }); return; }
    const item = await Listing.findOne({ slug: slug.data, status: "active" }).populate("sellerId", "verified").lean();
    if (!item) { res.status(404).json({ error: "Listing not found" }); return; }
    res.json({ item });
  } catch (error) { next(error); }
});

export default router;
