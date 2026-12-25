import type { NextFunction, Request, Response } from "express";
import * as service from "./seller.service";

export async function stats(req: Request, res: Response) {
  res.json({ success: true, data: await service.getSellerStats(req.user!.id) });
}

export async function sales(req: Request, res: Response) {
  res.json({ success: true, data: await service.listSales(req.user!.id) });
}

export async function reviews(req: Request, res: Response) {
  res.json({ success: true, data: await service.listSellerReviews(req.user!.id) });
}
export async function sellerHighlights(req: Request, res: Response, next: NextFunction) {
  try {
    const sellerId = String(req.user!.id); // copy the same way your stats controller reads it
    const data = await service.getSellerHighlights(sellerId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}