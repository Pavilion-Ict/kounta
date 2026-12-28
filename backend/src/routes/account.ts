import { Router } from "express";
import {
  getAccountProfile,
  updateAccountEmail,
  updateAccountPassword,
  updateAccountProfile,
} from "../controllers/accountController";
import { authenticateToken } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";

const router = Router();

router.use(authenticateToken);
router.get("/profile", asyncHandler(getAccountProfile));
router.put("/profile", asyncHandler(updateAccountProfile));
router.put("/email", asyncHandler(updateAccountEmail));
router.put("/password", asyncHandler(updateAccountPassword));

export default router;
