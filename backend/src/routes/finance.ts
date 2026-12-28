import { Router } from "express";
import {
  createExpense,
  createIncome,
  deleteExpense,
  deleteIncome,
  listExpenses,
  listIncome,
} from "../controllers/financeController";
import { authenticateToken } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { attachOrgContext, requireRole } from "../middleware/orgContext";

const router = Router();

router.use(authenticateToken);
router.use(attachOrgContext);

router.get("/expenses", asyncHandler(listExpenses));
router.post("/expenses", asyncHandler(createExpense));
router.delete("/expenses/:id", requireRole(["owner"]), asyncHandler(deleteExpense));

router.get("/income", asyncHandler(listIncome));
router.post("/income", asyncHandler(createIncome));
router.delete("/income/:id", requireRole(["owner"]), asyncHandler(deleteIncome));

export default router;
