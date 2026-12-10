import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { User } from "../models/User";
import { authenticate } from "../middleware/authenticate";

const router = Router();
const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  username: z.string().trim().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/),
  password: z.string().min(10).max(128),
  accountType: z.enum(["buyer", "creator"]).default("buyer")
});
const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128)
});

function issueToken(userId: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not configured");
  return jwt.sign({}, secret, { subject: userId, expiresIn: "7d", issuer: "ghoust-api", audience: "ghoust-app" });
}

function publicUser(user: any) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    username: user.username,
    accountType: user.accountType,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    verified: user.verified,
    createdAt: user.createdAt
  };
}

router.post("/register", async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please check your registration details", details: parsed.error.flatten() });
      return;
    }
    if (!process.env.JWT_SECRET) {
      res.status(503).json({ error: "Account services are not configured yet" });
      return;
    }
    const data = parsed.data;
    const email = data.email.toLowerCase();
    const username = data.username.toLowerCase();
    const existing = await User.findOne({ $or: [{ email }, { username }] }).select("_id email username").lean().exec() as { email?: string; username?: string } | null;
    if (existing) {
      res.status(409).json({ error: existing.email === email ? "An account with this email already exists" : "That username is already taken" });
      return;
    }
    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await User.create({ name: data.name, email, username, passwordHash, accountType: data.accountType });
    res.status(201).json({ user: publicUser(user), token: issueToken(user._id.toString()) });
  } catch (error: any) {
    if (error?.code === 11000) {
      res.status(409).json({ error: "That email or username is already registered" });
      return;
    }
    next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Enter a valid email and password" });
      return;
    }
    if (!process.env.JWT_SECRET) {
      res.status(503).json({ error: "Account services are not configured yet" });
      return;
    }
    const user = await User.findOne({ email: parsed.data.email.toLowerCase() }).select("+passwordHash");
    if (!user || user.status !== "active" || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      res.status(401).json({ error: "Email or password is incorrect" });
      return;
    }
    res.json({ user: publicUser(user), token: issueToken(user._id.toString()) });
  } catch (error) { next(error); }
});

router.get("/me", authenticate, async (req, res, next) => {
  try {
    const user = await User.findOne({ _id: req.userId, status: "active" }).lean();
    if (!user) {
      res.status(401).json({ error: "Account is unavailable" });
      return;
    }
    res.json({ user: publicUser(user) });
  } catch (error) { next(error); }
});


const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().trim().max(500).optional(),
  avatarUrl: z.string().trim().url().max(500).optional().or(z.literal(""))
});

router.patch("/me", authenticate, async (req, res, next) => {
  try {
    const parsed = profileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid profile details", details: parsed.error.flatten() });
      return;
    }
    const user = await User.findOneAndUpdate(
      { _id: req.userId, status: "active" },
      { $set: parsed.data },
      { new: true, runValidators: true }
    ).lean();
    if (!user) {
      res.status(404).json({ error: "Account not found" });
      return;
    }
    res.json({ user: publicUser(user) });
  } catch (error) { next(error); }
});

export default router;
