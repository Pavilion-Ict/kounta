import { Router } from "express";
import { getDashboardStats, getGlobalSummary } from "../controllers/dashboardController";
import { authenticateToken } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { attachOrgContext } from "../middleware/orgContext";

const router = Router();

router.use(authenticateToken);
router.use(attachOrgContext);

router.get("/stats", asyncHandler(getDashboardStats));
router.get("/summary", asyncHandler(getGlobalSummary));

export default router;
