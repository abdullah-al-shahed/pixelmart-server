import { Router } from "express";
import { featuredSellers, sellerProfile } from "./sellers.controller";

const router = Router();

router.get("/featured", featuredSellers);
router.get("/featured", featuredSellers);
router.get("/:id", sellerProfile);

export default router;