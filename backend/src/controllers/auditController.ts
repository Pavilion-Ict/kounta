import { Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { AuthRequest } from "../middleware/auth";
import { serializeAuditLogRow } from "../utils/serializers";

const querySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  action: z.enum(["ALL", "CREATE", "UPDATE", "DELETE"]).optional(),
});

export async function getAuditLogs(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const { page, limit, action } = querySchema.parse(req.query);

  const where = {
    organizationId: orgId,
    ...(action && action !== "ALL" ? { action } : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.auditLog.count({ where }),
  ]);

  res.json({
    data: rows.map(serializeAuditLogRow),
    total,
    page,
    limit,
  });
}
