import { Router } from "express";
import { verifyToken, verifyAdmin } from "../../middlewares/auth";
import {
  getCategories,
  addCategory,
  editCategory,
  removeCategory,
} from "./categories.controller";

const router = Router();

router.get("/", getCategories);
router.post("/", verifyToken, verifyAdmin, addCategory);
router.patch("/:id", verifyToken, verifyAdmin, editCategory);
router.delete("/:id", verifyToken, verifyAdmin, removeCategory);

export default router;