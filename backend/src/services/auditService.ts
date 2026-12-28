import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import { OrgRole } from "../middleware/auth";

export type AuditAction = "CREATE" | "UPDATE" | "DELETE";

export interface LogAuditParams {
  organizationId: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  entityTitle?: string;
  snapshot?: unknown;
  user?: {
    id: string;
    email?: string;
  };
  role?: OrgRole | null;
}

/**
 * Persists an immutable audit trail entry.
 * Resilient by design: logs errors without failing the parent mutation.
 */
export async function logAuditEvent(params: LogAuditParams): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        organizationId: params.organizationId,
        userId: params.user?.id ?? null,
        userEmail: params.user?.email ?? "System/Unknown",
        userRole: params.role ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: String(params.entityId),
        entityTitle: params.entityTitle ?? null,
        snapshot:
          params.snapshot !== undefined
            ? (params.snapshot as Prisma.InputJsonValue)
            : Prisma.JsonNull,
      },
    });
  } catch (err) {
    console.error("[AuditLog] Failed to create audit log:", err);
  }
}
