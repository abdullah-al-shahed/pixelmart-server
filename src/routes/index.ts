import { Router } from "express";
import usersRoutes from "../modules/users/users.route";
import categoriesRoutes from "../modules/categories/categories.route";
const router = Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

router.use("/users", usersRoutes);
router.use("/categories", categoriesRoutes);
export default router;