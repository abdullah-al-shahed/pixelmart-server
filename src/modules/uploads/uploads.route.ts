import { Router } from "express";
import { verifyToken } from "../../middlewares/auth";
import { sign } from "./uploads.controller";

const router = Router();

router.post("/sign", verifyToken, sign);

export default router;