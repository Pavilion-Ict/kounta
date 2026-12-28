import { Router } from "express";
import { getAuditLogs } from "../controllers/auditController";
import { authenticateToken } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { attachOrgContext } from "../middleware/orgContext";

const router = Router();

router.use(authenticateToken);
router.use(attachOrgContext);

router.get("/", asyncHandler(getAuditLogs));

export default router;
