import { Router } from "express";
import { verifyToken, verifySeller } from "../../middlewares/auth";
import {
  getProducts,
  getFeaturedProducts,
  getTrendingProducts,
  getProduct,
} from "./products.controller";
import {
  addProduct,
  listMine,
  getMine,
  editProduct,
  archiveProduct,
} from "./products.manage.controller";

const router = Router();

router.get("/", getProducts);
router.get("/featured", getFeaturedProducts);
router.get("/trending", getTrendingProducts);

router.get("/mine", verifyToken, verifySeller, listMine);
router.get("/mine/:id", verifyToken, verifySeller, getMine);
router.post("/", verifyToken, verifySeller, addProduct);

router.get("/:id", getProduct);
router.patch("/:id", verifyToken, verifySeller, editProduct);
router.delete("/:id", verifyToken, verifySeller, archiveProduct);

export default router;