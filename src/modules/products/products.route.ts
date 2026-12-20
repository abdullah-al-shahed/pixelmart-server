import { Router } from "express";
import {
  getProducts,
  getFeaturedProducts,
  getTrendingProducts,
  getProduct,
} from "./products.controller";

const router = Router();

router.get("/", getProducts);
router.get("/featured", getFeaturedProducts);
router.get("/trending", getTrendingProducts);
router.get("/:id", getProduct);

export default router;