import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../utils/ApiError";

export function rateLimit({ windowMs, max }: { windowMs: number; max: number }) {
  const hits = new Map<string, { count: number; reset: number }>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = req.ip ?? "unknown";

    if (hits.size > 1000) {
      for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    }

    const entry = hits.get(key);
    if (!entry || entry.reset < now) {
      hits.set(key, { count: 1, reset: now + windowMs });
      return next();
    }
    if (entry.count >= max) {
      res.setHeader("Retry-After", String(Math.ceil((entry.reset - now) / 1000)));
      return next(new ApiError(429, "Too many requests. Please try again later."));
    }
    entry.count += 1;
    next();
  };
}