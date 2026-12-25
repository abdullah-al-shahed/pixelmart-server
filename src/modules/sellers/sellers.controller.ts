import type { Request, Response, NextFunction } from "express";
import { getFeaturedSellers } from "./sellers.service";

export async function featuredSellers(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await getFeaturedSellers(6);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}