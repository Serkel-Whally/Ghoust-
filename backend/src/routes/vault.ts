import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/authenticate";
import { Listing } from "../models/Listing";
import { VaultItem } from "../models/VaultItem";

const router = Router();
router.use(authenticate);

router.get("/", async (req, res, next) => {
  try {
    const items = await VaultItem.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .populate({ path: "listingId", match: { status: "active" }, select: "title slug description kind category price currency images sellerName sellerSlug featured" })
      .lean()
      .exec();
    res.json({ items: items.filter((item) => item.listingId) });
  } catch (error) { next(error); }
});

router.post("/", async (req, res, next) => {
  try {
    const parsed = z.object({ listingId: z.string().regex(/^[a-f\d]{24}$/i) }).safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "A valid listing is required." }); return; }
    const listingExists = await Listing.exists({ _id: parsed.data.listingId, status: "active" });
    if (!listingExists) { res.status(404).json({ error: "This listing is no longer available." }); return; }
    await VaultItem.findOneAndUpdate(
      { userId: req.userId, listingId: parsed.data.listingId },
      { $setOnInsert: { userId: req.userId, listingId: parsed.data.listingId } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).exec();
    res.status(200).json({ saved: true });
  } catch (error) { next(error); }
});

router.delete("/:listingId", async (req, res, next) => {
  try {
    const parsed = z.string().regex(/^[a-f\d]{24}$/i).safeParse(req.params.listingId);
    if (!parsed.success) { res.status(400).json({ error: "Invalid listing identifier." }); return; }
    await VaultItem.deleteOne({ userId: req.userId, listingId: parsed.data });
    res.json({ saved: false });
  } catch (error) { next(error); }
});

export default router;
