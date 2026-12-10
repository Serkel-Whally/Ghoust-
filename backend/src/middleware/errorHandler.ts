import { NextFunction, Request, Response } from "express";

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  console.error("API request failed:", error);
  if (res.headersSent) return;
  res.status(500).json({ error: "An unexpected server error occurred" });
}
