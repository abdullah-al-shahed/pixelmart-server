import type { Request, Response } from "express";
import { createDownloadLink } from "./downloads.service";

export async function getDownloadLink(req: Request, res: Response) {
  const data = await createDownloadLink(
    req.user!.id,
    String(req.params.orderId),
    String(req.params.productId)
  );
  res.json({ success: true, data });
}