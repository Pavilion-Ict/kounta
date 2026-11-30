"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/utils/permissions";
import { logAuditEvent } from "@/utils/audit";

type CatalogueItem = {
  id: string;
  service_name: string;
  cop_rate: number;
  organization_id: string;
};

type StockLog = {
  id: string;
  date: string;
  opening_stock: string | null;
  additional_notes: string | null;
  closing_stock: string | null;
  organization_id: string;
};

export async function verifyCopPin(pin: string): Promise<boolean> {
  const secret = process.env.COP_SECRET_PIN;
  if (!secret) return false;
  return pin === secret;
}

export async function getCatalogue(orgId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("publishing_catalogue")
    .select("*")
    .eq('organization_id', orgId)
    .is('deleted_at', null)
    .order("service_name");
  
  if (error) {
    console.error("Error fetching catalogue:", error);
    return [];
  }
  
  return data as CatalogueItem[];
}

export async function updateCatalogue(services: { service_name: string; cop_rate: number }[], orgId: string) {
  await requireOwner(orgId);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const payload = services.map(s => ({ ...s, organization_id: orgId }));
  const { error } = await supabase
    .from("publishing_catalogue")
    .upsert(payload, { onConflict: "service_name, organization_id" });

  if (error) {
    throw new Error(error.message);
  }

  await logAuditEvent({
    organizationId: orgId,
    action: "UPDATE",
    entityType: "publishing_catalogue",
    entityId: orgId,
    entityTitle: `Catalogue Updated (${services.length} items)`,
    snapshot: services,
    user: user ? { id: user.id, email: user.email } : undefined,
    role: "owner",
  });
  
  revalidatePath("/fixed-cost-product");
}

export async function deleteCatalogueItem(serviceName: string, orgId: string) {
  await requireOwner(orgId);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Snapshot before soft delete
  const { data: existing } = await supabase
    .from("publishing_catalogue")
    .select("*")
    .eq("service_name", serviceName)
    .eq("organization_id", orgId)
    .single();

  const { error } = await supabase
    .from("publishing_catalogue")
    .update({
      deleted_at: new Date().toISOString(),
      deleted_by: user?.id || null,
    })
    .eq("service_name", serviceName)
    .eq("organization_id", orgId);
  
  if (error) {
    throw new Error(error.message);
  }

  await logAuditEvent({
    organizationId: orgId,
    action: "DELETE",
    entityType: "publishing_catalogue",
    entityId: existing?.id || serviceName,
    entityTitle: `Catalogue Item: ${serviceName} (COP: ₦${existing?.cop_rate ?? 0})`,
    snapshot: existing,
    user: user ? { id: user.id, email: user.email } : undefined,
    role: "owner",
  });
  
  revalidatePath("/fixed-cost-product");
}

export async function getStockLogs(orgId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inventory_record")
    .select("*")
    .eq('organization_id', orgId)
    .is('deleted_at', null)
    .order("date", { ascending: false });
  
  if (error) {
    console.error("Error fetching stock:", error);
    return [];
  }
  
  return data as StockLog[];
}

export async function saveStockLog(log: { date: string; opening_stock: string; additional_notes: string; closing_stock: string }, orgId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { error } = await supabase
    .from("inventory_record")
    .upsert({ ...log, organization_id: orgId }, { onConflict: "date, organization_id" });

  if (error) {
    throw new Error(error.message);
  }

  await logAuditEvent({
    organizationId: orgId,
    action: "UPDATE",
    entityType: "inventory_record",
    entityId: log.date,
    entityTitle: `Inventory Log: ${log.date}`,
    snapshot: log,
    user: user ? { id: user.id, email: user.email } : undefined,
  });
  
  revalidatePath("/fixed-cost-product");
}
