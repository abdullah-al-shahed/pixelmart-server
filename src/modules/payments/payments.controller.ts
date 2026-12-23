import type { Request, Response } from "express";
import { getMyOrderPayment } from "./payments.query";

export async function getOrderPayment(req: Request, res: Response) {
  const data = await getMyOrderPayment(req.user!.id, String(req.params.id));
  res.json({ success: true, data });
}