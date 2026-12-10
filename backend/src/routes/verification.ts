import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/authenticate";
import { User } from "../models/User";
import { VerificationApplication } from "../models/VerificationApplication";

const router = Router();
router.use(authenticate);

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const allowed = (process.env.ADMIN_EMAILS || "").split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
    if (!allowed.length) { res.status(503).json({ error: "Verification review is not configured." }); return; }
    const user = await User.findOne({ _id: req.userId, status: "active" }).select("email").lean().exec() as { email?: string } | null;
    if (!user?.email || !allowed.includes(user.email.toLowerCase())) {
      res.status(403).json({ error: "Administrator access required." });
      return;
    }
    next();
  } catch (error) { next(error); }
}

const applicationSchema = z.object({
  creatorName: z.string().trim().min(2).max(100),
  reason: z.string().trim().min(80).max(1500),
  portfolioLinks: z.array(z.string().url().max(500).refine(value => value.startsWith("https://") || value.startsWith("http://"), "Only HTTP and HTTPS links are accepted.")).min(1).max(5)
});

router.get("/me", async (req, res, next) => {
  try {
    const [user, application] = await Promise.all([
      User.findById(req.userId).select("accountType verified").lean().exec() as unknown as Promise<{ accountType: string; verified: boolean } | null>,
      VerificationApplication.findOne({ userId: req.userId }).sort({ createdAt: -1 }).lean().exec()
    ]);
    if (!user) { res.status(404).json({ error: "Account not found." }); return; }
    res.json({ verified: user.verified, accountType: user.accountType, application });
  } catch (error) { next(error); }
});

router.post("/", async (req, res, next) => {
  try {
    const parsed = applicationSchema.safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Please complete all application fields correctly.", details: parsed.error.flatten() }); return; }
    const user = await User.findOne({ _id: req.userId, status: "active" }).select("accountType verified").lean().exec() as unknown as { accountType: string; verified: boolean } | null;
    if (!user) { res.status(404).json({ error: "Account not found." }); return; }
    if (user.accountType !== "creator") { res.status(403).json({ error: "Creator accounts are required to apply." }); return; }
    if (user.verified) { res.status(409).json({ error: "This creator is already verified." }); return; }
    const pending = await VerificationApplication.exists({ userId: req.userId, status: "pending" });
    if (pending) { res.status(409).json({ error: "You already have an application awaiting review." }); return; }
    const application = await VerificationApplication.create({ ...parsed.data, userId: req.userId });
    res.status(201).json({ application });
  } catch (error: any) {
    if (error?.code === 11000) { res.status(409).json({ error: "You already have an application awaiting review." }); return; }
    next(error);
  }
});

router.get("/admin/applications", requireAdmin, async (req, res, next) => {
  try {
    const status = z.enum(["pending", "approved", "rejected"]).optional().safeParse(req.query.status);
    if (!status.success) { res.status(400).json({ error: "Invalid application status." }); return; }
    const filter = status.data ? { status: status.data } : {};
    const applications = await VerificationApplication.find(filter).sort({ createdAt: 1 }).limit(100)
      .populate("userId", "name username email accountType verified").lean().exec();
    res.json({ applications });
  } catch (error) { next(error); }
});

router.patch("/admin/applications/:applicationId", requireAdmin, async (req, res, next) => {
  try {
    const id = z.string().regex(/^[a-f\d]{24}$/i).safeParse(req.params.applicationId);
    const parsed = z.object({ status: z.enum(["approved", "rejected"]), reviewNote: z.string().trim().max(1000).default("") }).safeParse(req.body);
    if (!id.success || !parsed.success) { res.status(400).json({ error: "Invalid review request." }); return; }
    const application = await VerificationApplication.findOneAndUpdate(
      { _id: id.data, status: "pending" },
      { $set: { status: parsed.data.status, reviewNote: parsed.data.reviewNote, reviewedBy: req.userId, reviewedAt: new Date() } },
      { new: true, runValidators: true }
    ).lean().exec() as unknown as { userId: unknown } | null;
    if (!application) { res.status(404).json({ error: "Pending application not found. It may already have been reviewed." }); return; }
    await User.updateOne({ _id: application.userId }, { $set: { verified: parsed.data.status === "approved" } }).exec();
    res.json({ application });
  } catch (error) { next(error); }
});

export default router;
