import { Router } from "express";
import usersRoutes from "../modules/users/users.route";
import categoriesRoutes from "../modules/categories/categories.route";
import productsRoutes from "../modules/products/products.route";
import sellerApplicationsRoutes from "../modules/sellerApplications/sellerApplications.route";
import adminProductsRoutes from "../modules/products/products.admin.route";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

router.use("/users", usersRoutes);
router.use("/categories", categoriesRoutes);
router.use("/products", productsRoutes);
router.use("/seller-applications", sellerApplicationsRoutes);
router.use("/admin/products", adminProductsRoutes);

export default router;