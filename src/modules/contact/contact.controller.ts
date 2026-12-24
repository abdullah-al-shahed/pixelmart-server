import type { Request, Response } from "express";
import { saveMessage } from "./contact.service";

export async function create(req: Request, res: Response) {
  const data = await saveMessage(req.body);
  res.status(201).json({ success: true, data });
}