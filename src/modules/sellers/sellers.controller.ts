import type { Request, Response, NextFunction } from "express";
import { getFeaturedSellers, getSellerPublicProfile } from "./sellers.service";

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

export async function sellerProfile(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await getSellerPublicProfile(String(req.params.id));
    if (!data) {
      return res
        .status(404)
        .json({ success: false, message: "Seller not found" });
    }
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}