import { Router } from "express";
import { verifyToken, verifyBuyer } from "../../middlewares/auth";
import { getDownloadLink } from "./downloads.controller";

const router = Router();

router.get("/:orderId/:productId", verifyToken, verifyBuyer, getDownloadLink);

export default router;