import type { NextFunction, Request, Response } from "express";
import * as service from "./admin.service";
import { getAdminStats } from "./admin.stats.service";
import { getAdminCharts } from "./admin.charts.service";

const q = (req: Request) => req.query as Record<string, unknown>;

export async function userDetail(req: Request, res: Response) {
  res.json({ success: true, data: await service.getUserDetail(String(req.params.id)) });
}

export async function users(req: Request, res: Response) {
  const { items, pagination } = await service.listUsers(q(req));
  res.json({ success: true, data: items, pagination });
}

export async function updateUser(req: Request, res: Response) {
  const data = await service.updateUser(
    req.user!.id,
    String(req.params.id),
    req.body
  );
  res.json({ success: true, data });
}

export async function orders(req: Request, res: Response) {
  const { items, pagination } = await service.listOrders(q(req));
  res.json({ success: true, data: items, pagination });
}

export async function orderDetail(req: Request, res: Response) {
  res.json({
    success: true,
    data: await service.getOrderDetail(String(req.params.id)),
  });
}

export async function payments(req: Request, res: Response) {
  const { items, pagination, statuses } = await service.listPayments(q(req));
  res.json({ success: true, data: items, pagination, statuses });
}

export async function stats(_req: Request, res: Response) {
  res.json({ success: true, data: await getAdminStats() });
}

export async function reviews(req: Request, res: Response) {
  const { items, pagination } = await service.listReviews(q(req));
  res.json({ success: true, data: items, pagination });
}

export async function removeReview(req: Request, res: Response) {
  const data = await service.removeReview(String(req.params.id), req.body);
  res.json({ success: true, data });
}

export async function restoreReview(req: Request, res: Response) {
  const data = await service.restoreReview(String(req.params.id));
  res.json({ success: true, data });
}
export async function adminCharts(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await getAdminCharts();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}