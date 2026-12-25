import { Router } from "express";
import { verifyToken, verifySeller } from "../../middlewares/auth";
import * as c from "./seller.controller";

const router = Router();
router.use(verifyToken, verifySeller);

router.get("/stats", c.stats);
router.get("/sales", c.sales);
router.get("/reviews", c.reviews);
router.get("/highlights", c.sellerHighlights);

export default router;