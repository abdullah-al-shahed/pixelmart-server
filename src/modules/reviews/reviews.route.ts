import { Router } from "express";
import { verifyToken, verifyBuyer } from "../../middlewares/auth";
import * as c from "./reviews.controller";

const router = Router();

router.get("/latest", c.latestReviews);
router.get("/product/:productId", c.listForProduct); // public
router.get("/status/:productId", verifyToken, verifyBuyer, c.status);
router.post("/", verifyToken, verifyBuyer, c.create);
router.patch("/:id", verifyToken, verifyBuyer, c.update);
router.delete("/:id", verifyToken, verifyBuyer, c.remove);

export default router;