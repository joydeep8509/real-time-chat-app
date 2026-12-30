import { Router } from "express";
import {
  getMe,
  guestSession,
  login,
  register,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/guest", guestSession);
router.get("/me", requireAuth, getMe);

export default router;
