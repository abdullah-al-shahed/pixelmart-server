import { Router } from "express";
import { verifyToken, verifyAdmin } from "../../middlewares/auth";
import {
  adminList,
  adminSetStatus,
  adminDelete,
} from "./products.manage.controller";

const router = Router();

router.use(verifyToken, verifyAdmin);

router.get("/", adminList);
router.patch("/:id/status", adminSetStatus);
router.delete("/:id", adminDelete);

export default router;