import { Router } from "express";
import { verifyToken, verifyBuyer } from "../../middlewares/auth";
import { createSession, verify } from "./orders.controller";

const router = Router();

router.post("/session", verifyToken, verifyBuyer, createSession);
router.get("/verify", verifyToken, verifyBuyer, verify);

export default router;