import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

declare global {
  namespace Express {
    interface Request { userId?: string }
  }
}

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.header("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : "";
  const secret = process.env.JWT_SECRET;
  if (!token || !secret) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  try {
    const payload = jwt.verify(token, secret, { issuer: "ghoust-api", audience: "ghoust-app" });
    if (typeof payload !== "object" || typeof payload.sub !== "string") {
      res.status(401).json({ error: "Invalid or expired session" });
      return;
    }
    req.userId = payload.sub;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired session" });
  }
}
