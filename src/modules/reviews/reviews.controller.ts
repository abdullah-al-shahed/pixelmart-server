import type { NextFunction, Request, Response } from "express";
import * as service from "./reviews.service";

export async function listForProduct(req: Request, res: Response) {
  const data = await service.listProductReviews(String(req.params.productId));
  res.json({ success: true, data });
}

export async function status(req: Request, res: Response) {
  const data = await service.getReviewStatus(
    req.user!.id,
    String(req.params.productId)
  );
  res.json({ success: true, data });
}

export async function create(req: Request, res: Response) {
  const data = await service.createReview(req.user!, req.body);
  res.status(201).json({ success: true, data });
}

export async function update(req: Request, res: Response) {
  const data = await service.updateReview(
    req.user!.id,
    String(req.params.id),
    req.body
  );
  res.json({ success: true, data });
}

export async function remove(req: Request, res: Response) {
  await service.deleteReview(req.user!.id, String(req.params.id));
  res.json({ success: true });
}
export async function latestReviews(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await service.getLatestReviews(8);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}