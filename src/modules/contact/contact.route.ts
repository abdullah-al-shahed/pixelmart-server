import { Router } from "express";
import { rateLimit } from "../../middlewares/rateLimit";
import { create } from "./contact.controller";

const router = Router();
router.post("/", rateLimit({ windowMs: 10 * 60 * 1000, max: 5 }), create);

export default router;