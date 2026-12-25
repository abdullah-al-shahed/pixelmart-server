import { Router } from "express";
import usersRoutes from "../modules/users/users.route";
import categoriesRoutes from "../modules/categories/categories.route";
import productsRoutes from "../modules/products/products.route";
import sellerApplicationsRoutes from "../modules/sellerApplications/sellerApplications.route";
import adminProductsRoutes from "../modules/products/products.admin.route";
import uploadsRoutes from "../modules/uploads/uploads.route";
import checkoutRoutes from "../modules/orders/checkout.route";
import ordersRoutes from "../modules/orders/orders.route";
import downloadsRouter from "../modules/downloads/downloads.route";
import reviewsRouter from "../modules/reviews/reviews.route";
import adminRouter from "../modules/admin/admin.route";
import buyerRouter from "../modules/buyer/buyer.route";
import aiRouter from "../modules/ai/ai.route";
import contactRouter from "../modules/contact/contact.route";
import sellersRoute from "../modules/sellers/sellers.route";
import sellerRouter from "../modules/seller/seller.route";
const router = Router();



router.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

router.use("/users", usersRoutes);
router.use("/categories", categoriesRoutes);
router.use("/products", productsRoutes);
router.use("/seller-applications", sellerApplicationsRoutes);
router.use("/admin/products", adminProductsRoutes);
router.use("/admin", adminRouter);
router.use("/uploads", uploadsRoutes);
router.use("/checkout", checkoutRoutes);
router.use("/orders", ordersRoutes);
router.use("/downloads", downloadsRouter);
router.use("/reviews", reviewsRouter);
router.use("/buyer", buyerRouter);
router.use("/ai", aiRouter);
router.use("/contact", contactRouter);
router.use("/sellers", sellersRoute);
router.use("/seller", sellerRouter);
export default router;