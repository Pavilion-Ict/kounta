import { Router } from "express";
import { getUnpaidBalances, recordDebtPayment } from "../controllers/unpaidBalancesController";
import { authenticateToken } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { attachOrgContext } from "../middleware/orgContext";

const router = Router();

router.use(authenticateToken);
router.use(attachOrgContext);

router.get("/", asyncHandler(getUnpaidBalances));
router.post("/payments", asyncHandler(recordDebtPayment));

export default router;
