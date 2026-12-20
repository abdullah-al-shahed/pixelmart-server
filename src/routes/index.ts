import { Router } from "express";
import usersRoutes from "../modules/users/users.route";
const router = Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

router.use("/users", usersRoutes);

export default router;