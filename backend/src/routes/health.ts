import { Router } from "express";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { authenticateToken, AuthRequest } from "../middleware/auth";
import { attachOrgContext } from "../middleware/orgContext";
import { asyncHandler } from "../middleware/errorHandler";

const router = Router();

/**
 * Public health probe. Reports database status if DATABASE_URL is configured.
 */
router.get(
  "/health",
  asyncHandler(async (_req, res) => {
    let database: "connected" | "not_configured" | "error" = "not_configured";

    if (env.DATABASE_URL) {
      try {
        await prisma.$queryRaw`SELECT 1`;
        database = "connected";
      } catch {
        database = "error";
      }
    }

    res.json({
      status: "ok",
      service: "kounta-server",
      database,
      timestamp: new Date().toISOString(),
    });
  })
);

/**
 * Milestone 2 verification endpoint: confirms Bearer JWT + x-org-id RBAC resolution.
 */
router.get(
  "/auth/context",
  authenticateToken,
  attachOrgContext,
  (req: AuthRequest, res) => {
    res.json({
      user: req.user,
      orgContext: req.orgContext,
    });
  }
);

export default router;
