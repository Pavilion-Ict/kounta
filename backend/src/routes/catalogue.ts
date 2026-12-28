import { Router } from "express";
import {
  deleteCatalogueItem,
  getCatalogue,
  upsertCatalogue,
  verifyCopPin,
} from "../controllers/catalogueInventoryController";
import { authenticateToken } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { attachOrgContext, requireRole } from "../middleware/orgContext";

const router = Router();

router.use(authenticateToken);
router.use(attachOrgContext);

router.post("/verify-pin", asyncHandler(verifyCopPin));
router.get("/", asyncHandler(getCatalogue));
router.put("/", requireRole(["owner"]), asyncHandler(upsertCatalogue));
router.delete("/:serviceName", requireRole(["owner"]), asyncHandler(deleteCatalogueItem));

export default router;
