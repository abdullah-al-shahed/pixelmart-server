import { Request, Response } from "express";
import * as service from "./categories.service";

export const getCategories = async (_req: Request, res: Response) => {
  const data = await service.listCategories(true);
  res.json({ success: true, data });
};

export const addCategory = async (req: Request, res: Response) => {
  const data = await service.createCategory(req.body ?? {});
  res.status(201).json({ success: true, data });
};

export const editCategory = async (req: Request, res: Response) => {
  const data = await service.updateCategory(String(req.params.id), req.body ?? {});
  res.json({ success: true, data });
};

export const removeCategory = async (req: Request, res: Response) => {
  await service.deleteCategory(String(req.params.id));
  res.json({ success: true, message: "Category deleted" });
};