import { Request, Response } from "express";
import * as seller from "./products.seller.service";
import * as admin from "./products.admin.service";

export const addProduct = async (req: Request, res: Response) => {
  const data = await seller.createProduct(
    { id: req.user!.id, name: req.user!.name },
    req.body ?? {}
  );
  res.status(201).json({ success: true, data });
};

export const listMine = async (req: Request, res: Response) => {
  const result = await seller.listMyProducts(req.user!.id, req.query);
  res.json({ success: true, ...result });
};

export const getMine = async (req: Request, res: Response) => {
  const data = await seller.getMyProduct(req.user!.id, String(req.params.id));
  res.json({ success: true, data });
};

export const editProduct = async (req: Request, res: Response) => {
  const data = await seller.updateMyProduct(
    req.user!.id,
    String(req.params.id),
    req.body ?? {}
  );
  res.json({ success: true, data });
};

export const archiveProduct = async (req: Request, res: Response) => {
  await seller.archiveMyProduct(req.user!.id, String(req.params.id));
  res.json({ success: true, message: "Product archived" });
};

export const adminList = async (req: Request, res: Response) => {
  const result = await admin.listAllProducts(req.query);
  res.json({ success: true, ...result });
};

export const adminSetStatus = async (req: Request, res: Response) => {
  const { status, reason } = req.body ?? {};
  const data = await admin.setProductStatus(String(req.params.id), status, reason);
  res.json({ success: true, data });
};

export const adminDelete = async (req: Request, res: Response) => {
  await admin.deleteProduct(String(req.params.id));
  res.json({ success: true, message: "Product deleted" });
};