import { createClient } from "@/utils/supabase/server";
import { getCurrentUserRole } from "@/utils/permissions";

export type AuditAction = "CREATE" | "UPDATE" | "DELETE";

export interface LogAuditParams {
  organizationId: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  entityTitle?: string;
  snapshot?: any;
  user?: {
    id: string;
    email?: string;
  };
  role?: "owner" | "staff" | null;
}

/**
 * Logs an activity into the audit_logs table.
 * Designed to be resilient: errors are logged to console without breaking the caller.
 */
export async function logAuditEvent(params: LogAuditParams): Promise<void> {
  try {
    const supabase = await createClient();

    let userId = params.user?.id;
    let userEmail = params.user?.email;
    let userRole = params.role;

    if (!userId) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        userId = user.id;
        userEmail = user.email;
      }
    }

    if (!userRole && params.organizationId) {
      userRole = await getCurrentUserRole(params.organizationId);
    }

    const { error } = await supabase.from("audit_logs").insert([
      {
        organization_id: params.organizationId,
        user_id: userId || null,
        user_email: userEmail || "System/Unknown",
        user_role: userRole || null,
        action: params.action,
        entity_type: params.entityType,
        entity_id: String(params.entityId),
        entity_title: params.entityTitle || null,
        snapshot: params.snapshot || null,
      },
    ]);

    if (error) {
      console.error("[AuditLog] Failed to insert audit log:", error);
    }
  } catch (err) {
    console.error("[AuditLog] Unexpected error logging audit event:", err);
  }
}
