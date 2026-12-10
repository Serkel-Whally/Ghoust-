import { Router } from "express";
import { z } from "zod";
import { Listing } from "../models/Listing";

const router = Router();

const querySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
  kind: z.enum(["digital", "physical", "service"]).optional(),
  sort: z.enum(["newest", "price_asc", "price_desc"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(40).default(12)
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
    const sortOption = sort === "price_asc" ? { price: 1 as const } :
      sort === "price_desc" ? { price: -1 as const } : { publishedAt: -1 as const, createdAt: -1 as const };
    const [items, total] = await Promise.all([
      Listing.find(filter).select("-__v").sort(sortOption).skip((page - 1) * limit).limit(limit).lean(),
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
    const item = await Listing.findOne({ slug: slug.data, status: "active" }).lean();
    if (!item) { res.status(404).json({ error: "Listing not found" }); return; }
    res.json({ item });
  } catch (error) { next(error); }
});

export default router;
