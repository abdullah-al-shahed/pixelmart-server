import { Router } from "express";
import {
  verifyToken,
  verifyAdmin,
  verifyBuyer,
} from "../../middlewares/auth";
import { submit, mine, list, review } from "./sellerApplications.controller";

const router = Router();

router.post("/", verifyToken, verifyBuyer, submit);
router.get("/me", verifyToken, mine);
router.get("/", verifyToken, verifyAdmin, list);
router.patch("/:userId", verifyToken, verifyAdmin, review);

export default router;