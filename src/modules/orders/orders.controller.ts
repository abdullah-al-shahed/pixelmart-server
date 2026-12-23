import { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError";
import * as service from "./orders.service";

export const createSession = async (req: Request, res: Response) => {
  const data = await service.createCheckoutSession(
    { id: req.user!.id, name: req.user!.name, email: req.user!.email },
    req.body ?? {}
  );
  res.status(201).json({ success: true, data });
};

export const verify = async (req: Request, res: Response) => {
  const sessionId = String(req.query.session_id ?? "");
  if (!sessionId) throw new ApiError(400, "session_id is required");
  const data = await service.verifyCheckout(req.user!.id, sessionId);
  res.json({ success: true, data });
};

export const myOrders = async (req: Request, res: Response) => {
  const result = await service.listMyOrders(req.user!.id, req.query);
  res.json({ success: true, ...result });
};

export const myOrder = async (req: Request, res: Response) => {
  const data = await service.getMyOrder(req.user!.id, String(req.params.id));
  res.json({ success: true, data });
};