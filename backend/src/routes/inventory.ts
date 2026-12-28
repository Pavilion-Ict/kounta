import { Router } from "express";
import { getStockLogs, saveStockLog } from "../controllers/catalogueInventoryController";
import { authenticateToken } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { attachOrgContext } from "../middleware/orgContext";

const router = Router();

router.use(authenticateToken);
router.use(attachOrgContext);

router.get("/", asyncHandler(getStockLogs));
router.post("/", asyncHandler(saveStockLog));
router.put("/", asyncHandler(saveStockLog));

export default router;
