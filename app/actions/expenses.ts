"use server";

import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/utils/permissions";
import { logAuditEvent } from "@/utils/audit";

async function getOrgId(): Promise<string> {
  const cookieStore = await cookies();
  const orgId = cookieStore.get('current_org_id')?.value;
  if (!orgId) throw new Error("No organization selected");
  return orgId;
}

export async function addExpense(data: any, path: string) {
  const supabase = await createClient();
  const orgId = await getOrgId();
  const { data: { user } } = await supabase.auth.getUser();

  const payload = {
    entry_date: data.entry_date,
    category: data.category,
    description: data.description,
    amount: data.amount,
    organization_id: orgId,
  };

  const { data: inserted, error } = await supabase
    .from('company_expenses')
    .insert([payload])
    .select()
    .single();

  if (error) {
    console.error("Add expense error:", error);
    throw new Error("Failed to add expense");
  }

  await logAuditEvent({
    organizationId: orgId,
    action: "CREATE",
    entityType: "company_expenses",
    entityId: inserted?.id || "unknown",
    entityTitle: `Expense: ${data.category || "General"} - ${data.description || ""} (₦${data.amount ?? 0})`,
    snapshot: inserted || payload,
    user: user ? { id: user.id, email: user.email } : undefined,
  });

  revalidatePath(path);
}

export async function deleteExpense(id: string, path: string) {
  const orgId = await getOrgId();
  await requireOwner(orgId);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Fetch snapshot before soft deleting
  const { data: existing } = await supabase
    .from('company_expenses')
    .select('*')
    .eq('id', id)
    .eq('organization_id', orgId)
    .single();

  // Soft delete
  const { error } = await supabase
    .from('company_expenses')
    .update({
      deleted_at: new Date().toISOString(),
      deleted_by: user?.id || null,
    })
    .eq('id', id)
    .eq('organization_id', orgId);

  if (error) {
    console.error("Delete expense error:", error);
    throw new Error("Failed to delete expense");
  }

  await logAuditEvent({
    organizationId: orgId,
    action: "DELETE",
    entityType: "company_expenses",
    entityId: id,
    entityTitle: existing ? `Expense: ${existing.category || ""} - ${existing.description || ""} (₦${existing.amount ?? 0})` : undefined,
    snapshot: existing,
    user: user ? { id: user.id, email: user.email } : undefined,
    role: "owner",
  });

  revalidatePath(path);
}

export async function addIncome(data: any, path: string) {
  const supabase = await createClient();
  const orgId = await getOrgId();
  const { data: { user } } = await supabase.auth.getUser();

  const payload = {
    entry_date: data.entry_date,
    source: data.source,
    description: data.description,
    amount: data.amount,
    organization_id: orgId,
  };

  const { data: inserted, error } = await supabase
    .from('company_income')
    .insert([payload])
    .select()
    .single();

  if (error) {
    console.error("Add income error:", error);
    throw new Error("Failed to add income");
  }

  await logAuditEvent({
    organizationId: orgId,
    action: "CREATE",
    entityType: "company_income",
    entityId: inserted?.id || "unknown",
    entityTitle: `Income: ${data.source || "General"} - ${data.description || ""} (₦${data.amount ?? 0})`,
    snapshot: inserted || payload,
    user: user ? { id: user.id, email: user.email } : undefined,
  });

  revalidatePath(path);
}

export async function deleteIncome(id: string, path: string) {
  const orgId = await getOrgId();
  await requireOwner(orgId);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Fetch snapshot before soft deleting
  const { data: existing } = await supabase
    .from('company_income')
    .select('*')
    .eq('id', id)
    .eq('organization_id', orgId)
    .single();

  // Soft delete
  const { error } = await supabase
    .from('company_income')
    .update({
      deleted_at: new Date().toISOString(),
      deleted_by: user?.id || null,
    })
    .eq('id', id)
    .eq('organization_id', orgId);

  if (error) {
    console.error("Delete income error:", error);
    throw new Error("Failed to delete income");
  }

  await logAuditEvent({
    organizationId: orgId,
    action: "DELETE",
    entityType: "company_income",
    entityId: id,
    entityTitle: existing ? `Income: ${existing.source || ""} - ${existing.description || ""} (₦${existing.amount ?? 0})` : undefined,
    snapshot: existing,
    user: user ? { id: user.id, email: user.email } : undefined,
    role: "owner",
  });

  revalidatePath(path);
}
