import { Router } from "express";
import { verifyToken, verifyBuyer } from "../../middlewares/auth";
import * as c from "./buyer.controller";

const router = Router();
router.use(verifyToken, verifyBuyer);

router.get("/stats", c.stats);
router.get("/reviews", c.reviews);

export default router;