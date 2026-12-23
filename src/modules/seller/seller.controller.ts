import type { Request, Response } from "express";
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