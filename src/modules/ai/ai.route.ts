import { Router } from "express";
import { rateLimit } from "../../middlewares/rateLimit";
import { recommend } from "./ai.controller";

const router = Router();
router.post("/recommend", rateLimit({ windowMs: 10 * 60 * 1000, max: 8 }), recommend);

export default router;