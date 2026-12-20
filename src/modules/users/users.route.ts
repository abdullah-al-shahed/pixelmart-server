import { Router } from "express";
import { verifyToken } from "../../middlewares/auth";
import { getMe } from "./users.controller";

const router = Router();

router.get("/me", verifyToken, getMe);

export default router;