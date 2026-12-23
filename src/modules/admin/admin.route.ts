import { Router } from "express";
import { verifyToken, verifyAdmin } from "../../middlewares/auth";
import * as c from "./admin.controller";

const router = Router();
router.use(verifyToken, verifyAdmin);

router.get("/users", c.users);
router.patch("/users/:id", c.updateUser);
router.get("/orders", c.orders);
router.get("/orders/:id", c.orderDetail);
router.get("/payments", c.payments);

export default router;