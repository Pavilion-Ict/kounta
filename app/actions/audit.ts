"use server";

import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";

export interface AuditLogItem {
  id: string;
  organization_id: string;
  user_id: string | null;
  user_email: string | null;
  user_role: string | null;
  action: "CREATE" | "UPDATE" | "DELETE";
  entity_type: string;
  entity_id: string;
  entity_title: string | null;
  snapshot: any;
  created_at: string;
}

export async function getAuditLogs(page = 1, limit = 50, filterAction?: string) {
  const supabase = await createClient();
  const cookieStore = await cookies();
  const orgId = cookieStore.get("current_org_id")?.value;

  if (!orgId) {
    throw new Error("No organization selected");
  }

  let query = supabase
    .from("audit_logs")
    .select("*", { count: "exact" })
    .eq("organization_id", orgId)
    .order("created_at", { ascending: false })
    .range((page - 1) * limit, page * limit - 1);

  if (filterAction && filterAction !== "ALL") {
    query = query.eq("action", filterAction);
  }

  const { data, count, error } = await query;

  if (error) {
    console.error("Error fetching audit logs:", error);
    return { data: [] as AuditLogItem[], total: 0 };
  }

  return { data: (data as AuditLogItem[]) || [], total: count || 0 };
}
