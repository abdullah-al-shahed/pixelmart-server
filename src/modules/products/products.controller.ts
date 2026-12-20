import { Request, Response } from "express";
import * as service from "./products.service";

export const getProducts = async (req: Request, res: Response) => {
  const result = await service.listProducts(req.query);
  res.json({ success: true, ...result });
};

export const getFeaturedProducts = async (_req: Request, res: Response) => {
  res.json({ success: true, data: await service.getFeatured() });
};

export const getTrendingProducts = async (_req: Request, res: Response) => {
  res.json({ success: true, data: await service.getTrending() });
};

export const getProduct = async (req: Request, res: Response) => {
  const data = await service.getApprovedById(String(req.params.id));
  res.json({ success: true, data });
};