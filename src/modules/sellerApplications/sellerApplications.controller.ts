import { Request, Response } from "express";
import * as service from "./sellerApplications.service";

export const submit = async (req: Request, res: Response) => {
  const data = await service.submitApplication(req.user!.id, req.body ?? {});
  res.status(201).json({ success: true, data });
};

export const mine = async (req: Request, res: Response) => {
  const data = await service.getMyApplication(req.user!.id);
  res.json({ success: true, data });
};

export const list = async (req: Request, res: Response) => {
  const result = await service.listApplications(req.query);
  res.json({ success: true, ...result });
};

export const review = async (req: Request, res: Response) => {
  const { decision, note } = req.body ?? {};
  const data = await service.reviewApplication(
    String(req.params.userId),
    decision,
    note
  );
  res.json({ success: true, data });
};