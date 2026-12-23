import { Router } from "express";
import usersRoutes from "../modules/users/users.route";
import categoriesRoutes from "../modules/categories/categories.route";
import productsRoutes from "../modules/products/products.route";
import sellerApplicationsRoutes from "../modules/sellerApplications/sellerApplications.route";
import adminProductsRoutes from "../modules/products/products.admin.route";
import uploadsRoutes from "../modules/uploads/uploads.route";
const router = Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

router.use("/users", usersRoutes);
router.use("/categories", categoriesRoutes);
router.use("/products", productsRoutes);
router.use("/seller-applications", sellerApplicationsRoutes);
router.use("/admin/products", adminProductsRoutes);
router.use("/uploads", uploadsRoutes);

export default router;