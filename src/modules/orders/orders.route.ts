import { Router } from "express";
import { verifyToken, verifyBuyer } from "../../middlewares/auth";
import { myOrders, myOrder } from "./orders.controller";
import { getOrderPayment } from "../payments/payments.controller";

const router = Router();

router.get("/mine", verifyToken, verifyBuyer, myOrders);
router.get("/:id", verifyToken, verifyBuyer, myOrder);
router.get("/:id/payment", verifyToken, verifyBuyer, getOrderPayment);

export default router;