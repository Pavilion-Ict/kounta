import { NextFunction, Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { AuthRequest, OrgRole } from "./auth";

const uuidSchema = z.string().uuid();

/**
 * Resolves the target organization from `x-org-id` header or `orgId` query param,
 * verifies active membership in PostgreSQL via Prisma, and attaches `req.orgContext`.
 */
export async function attachOrgContext(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    const rawOrgId =
      (req.headers["x-org-id"] as string | undefined) ||
      (typeof req.query.orgId === "string" ? req.query.orgId : undefined);

    if (!rawOrgId) {
      res.status(400).json({ error: "Missing x-org-id header" });
      return;
    }

    const parsedOrgId = uuidSchema.safeParse(rawOrgId);
    if (!parsedOrgId.success) {
      res.status(400).json({ error: "Invalid organization ID format" });
      return;
    }

    const membership = await prisma.membership.findFirst({
      where: {
        userId: req.user.id,
        organizationId: parsedOrgId.data,
        status: "active",
      },
      select: {
        role: true,
      },
    });

    if (!membership) {
      res.status(403).json({ error: "Access denied to this organization" });
      return;
    }

    const role: OrgRole = membership.role === "owner" ? "owner" : "staff";
    req.orgContext = {
      orgId: parsedOrgId.data,
      role,
    };

    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Route-level RBAC guard restricting access to the specified organization roles.
 */
export function requireRole(allowedRoles: OrgRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.orgContext || !allowedRoles.includes(req.orgContext.role)) {
      res.status(403).json({ error: "Insufficient permissions for this action" });
      return;
    }
    next();
  };
}
