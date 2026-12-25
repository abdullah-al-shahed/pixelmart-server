import { Router } from "express";
import { featuredSellers } from "./sellers.controller";

const router = Router();

router.get("/featured", featuredSellers);

export default router;