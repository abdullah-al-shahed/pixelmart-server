import { Router } from "express";
import { verifyToken, verifyAdmin } from "../../middlewares/auth";
import * as c from "./admin.controller";

const router = Router();
router.use(verifyToken, verifyAdmin);

router.get("/users", c.users);
router.get("/users/:id", c.userDetail);
router.patch("/users/:id", c.updateUser);
router.get("/orders", c.orders);
router.get("/orders/:id", c.orderDetail);
router.get("/payments", c.payments);
router.get("/stats", c.stats);
router.get("/reviews", c.reviews);
router.get("/charts", c.adminCharts);
router.patch("/reviews/:id/remove", c.removeReview);
router.patch("/reviews/:id/restore", c.restoreReview);


export default router;