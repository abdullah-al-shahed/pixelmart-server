import { Router } from "express";
import { verifyToken, verifyBuyer } from "../../middlewares/auth";
import { myOrders, myOrder } from "./orders.controller";

const router = Router();

router.get("/mine", verifyToken, verifyBuyer, myOrders);
router.get("/:id", verifyToken, verifyBuyer, myOrder);

export default router;