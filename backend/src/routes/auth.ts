import { Router } from "express";
import {
  forgotPassword,
  getMe,
  googleAuthCallback,
  googleAuthRedirect,
  login,
  resetPassword,
  signup,
  verifyMagicLink,
} from "../controllers/authController";
import { authenticateToken } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";

const router = Router();

router.post("/signup", asyncHandler(signup));
router.post("/login", asyncHandler(login));
router.get("/me", authenticateToken, asyncHandler(getMe));

router.post("/forgot-password", asyncHandler(forgotPassword));
router.post("/reset-password", asyncHandler(resetPassword));
router.post("/verify-magic-link", asyncHandler(verifyMagicLink));

router.get("/google", asyncHandler(googleAuthRedirect));
router.get("/google/callback", asyncHandler(googleAuthCallback));

export default router;
