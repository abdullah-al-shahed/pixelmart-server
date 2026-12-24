import type { Request, Response } from "express";
import { recommendProducts } from "./ai.service";

export async function recommend(req: Request, res: Response) {
  const data = await recommendProducts((req.body as { prompt?: unknown })?.prompt);
  res.json({ success: true, data });
}