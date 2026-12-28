import { Router } from "express";
import {
  createOrganization,
  getCurrentOrganization,
  listMyOrganizations,
  updateOrgLogo,
  updateOrgName,
  uploadOrgLogo,
} from "../controllers/organizationsController";
import { authenticateToken } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { attachOrgContext, requireRole } from "../middleware/orgContext";

const router = Router();

router.use(authenticateToken);

router.get("/", asyncHandler(listMyOrganizations));
router.post("/", asyncHandler(createOrganization));

router.get("/current", attachOrgContext, asyncHandler(getCurrentOrganization));
router.put(
  "/current/name",
  attachOrgContext,
  requireRole(["owner"]),
  asyncHandler(updateOrgName)
);
router.put(
  "/current/logo",
  attachOrgContext,
  requireRole(["owner"]),
  asyncHandler(updateOrgLogo)
);
router.post(
  "/current/logo/upload",
  attachOrgContext,
  requireRole(["owner"]),
  asyncHandler(uploadOrgLogo)
);

export default router;
