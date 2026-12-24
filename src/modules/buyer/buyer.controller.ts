import type { Request, Response } from "express";
import * as service from "./buyer.service";

export async function stats(req: Request, res: Response) {
  res.json({ success: true, data: await service.getBuyerStats(req.user!.id) });
}

export async function reviews(req: Request, res: Response) {
  res.json({ success: true, data: await service.listMyReviews(req.user!.id) });
}