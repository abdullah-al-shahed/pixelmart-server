import { Request, Response } from "express";
import * as service from "./uploads.service";

export const sign = async (req: Request, res: Response) => {
  const data = await service.createSignedUpload(
    { id: req.user!.id, role: req.user!.role },
    req.body ?? {}
  );
  res.json({ success: true, data });
};