"use server";
import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/utils/permissions";
import { logAuditEvent } from "@/utils/audit";

// ── SALES LEDGER ACTIONS ──────────────────────────────────────────────────────
export async function addLedgerEntry(tableName: string, data: any, orgId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const mappedData = {
    entry_date: data.entryDate || data.entry_date,
    client_name: data.clientName || data.client_name,
    description: data.description,
    qty: data.qty,
    price: data.price,
    balance: data.balance,
    payment_method: data.paymentMethod || data.payment_method,
    delivery_method: data.deliveryMethod || data.delivery_method,
    organization_id: orgId,
    ...(data.expenses !== undefined && { expenses: data.expenses }),
    ...(data.note !== undefined && { note: data.note }),
  };

  const { data: inserted, error } = await supabase
    .from(tableName)
    .insert([mappedData])
    .select()
    .single();

  if (error) {
    console.error("Supabase insert error:", error);
    throw new Error("Failed to add entry");
  }

  await logAuditEvent({
    organizationId: orgId,
    action: "CREATE",
    entityType: tableName,
    entityId: inserted?.id || "unknown",
    entityTitle: `${mappedData.client_name || "Client"} - ${mappedData.description || "Entry"} (₦${mappedData.price ?? 0})`,
    snapshot: inserted || mappedData,
    user: user ? { id: user.id, email: user.email } : undefined,
  });

  revalidatePath(`/${tableName.replace('_ledger', '').replace('_', '-')}`);
}

export async function updateLedgerEntry(tableName: string, id: string, data: any, orgId: string) {
  await requireOwner(orgId);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Snapshot before update
  const { data: existing } = await supabase
    .from(tableName)
    .select("*")
    .eq('id', id)
    .eq('organization_id', orgId)
    .single();

  const mappedData = {
    ...(data.entryDate && { entry_date: data.entryDate }),
    ...(data.clientName && { client_name: data.clientName }),
    ...(data.description && { description: data.description }),
    ...(data.qty !== undefined && { qty: data.qty }),
    ...(data.price !== undefined && { price: data.price }),
    ...(data.balance !== undefined && { balance: data.balance }),
    ...(data.expenses !== undefined && { expenses: data.expenses }),
    ...(data.paymentMethod && { payment_method: data.paymentMethod }),
    ...(data.deliveryMethod && { delivery_method: data.deliveryMethod }),
    ...(data.note !== undefined && { note: data.note }),
  };

  const { data: updated, error } = await supabase
    .from(tableName)
    .update(mappedData)
    .eq('id', id)
    .eq('organization_id', orgId)
    .select()
    .single();

  if (error) {
    console.error("Supabase update error:", error);
    throw new Error("Failed to update entry");
  }

  await logAuditEvent({
    organizationId: orgId,
    action: "UPDATE",
    entityType: tableName,
    entityId: id,
    entityTitle: `${mappedData.client_name || existing?.client_name || "Client"} - ${mappedData.description || existing?.description || "Entry"}`,
    snapshot: { before: existing, after: updated || mappedData },
    user: user ? { id: user.id, email: user.email } : undefined,
    role: "owner",
  });

  revalidatePath(`/${tableName.replace('_ledger', '').replace('_', '-')}`);
}

export async function deleteLedgerEntry(tableName: string, id: string, orgId: string) {
  await requireOwner(orgId);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Snapshot before soft delete
  const { data: existing } = await supabase
    .from(tableName)
    .select("*")
    .eq('id', id)
    .eq('organization_id', orgId)
    .single();

  // Soft delete: sets deleted_at and deleted_by
  const { error } = await supabase
    .from(tableName)
    .update({
      deleted_at: new Date().toISOString(),
      deleted_by: user?.id || null,
    })
    .eq('id', id)
    .eq('organization_id', orgId);

  if (error) {
    console.error("Supabase soft delete error:", error);
    throw new Error("Failed to delete entry");
  }

  await logAuditEvent({
    organizationId: orgId,
    action: "DELETE",
    entityType: tableName,
    entityId: id,
    entityTitle: existing ? `${existing.client_name || "Client"} - ${existing.description || "Entry"} (₦${existing.price ?? 0})` : undefined,
    snapshot: existing,
    user: user ? { id: user.id, email: user.email } : undefined,
    role: "owner",
  });

  revalidatePath(`/${tableName.replace('_ledger', '').replace('_', '-')}`);
}

// ── COP ACTIONS ───────────────────────────────────────────────────────────────
export async function addCopEntry(tableName: string, data: {
  entryDate: string;
  item: string;
  note: string;
  amount: number;
}, orgId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const copTableName = tableName.replace('_ledger', '_cop');

  const insertPayload = {
    entry_date: data.entryDate,
    item: data.item,
    note: data.note,
    amount: data.amount,
    organization_id: orgId
  };

  const { data: inserted, error } = await supabase
    .from(copTableName)
    .insert([insertPayload])
    .select()
    .single();

  if (error) {
    console.error("Supabase insert COP error:", error);
    throw new Error("Failed to add COP entry");
  }

  await logAuditEvent({
    organizationId: orgId,
    action: "CREATE",
    entityType: copTableName,
    entityId: inserted?.id || "unknown",
    entityTitle: `COP: ${data.item} (₦${data.amount})`,
    snapshot: inserted || insertPayload,
    user: user ? { id: user.id, email: user.email } : undefined,
  });

  revalidatePath(`/${tableName.replace('_ledger', '').replace('_', '-')}`);
}

export async function deleteCopEntry(tableName: string, id: string, orgId: string) {
  await requireOwner(orgId);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const copTableName = tableName.replace('_ledger', '_cop');

  // Snapshot before soft delete
  const { data: existing } = await supabase
    .from(copTableName)
    .select("*")
    .eq('id', id)
    .eq('organization_id', orgId)
    .single();

  // Soft delete: sets deleted_at and deleted_by
  const { error } = await supabase
    .from(copTableName)
    .update({
      deleted_at: new Date().toISOString(),
      deleted_by: user?.id || null,
    })
    .eq('id', id)
    .eq('organization_id', orgId);

  if (error) {
    console.error("Supabase soft delete COP error:", error);
    throw new Error("Failed to delete COP entry");
  }

  await logAuditEvent({
    organizationId: orgId,
    action: "DELETE",
    entityType: copTableName,
    entityId: id,
    entityTitle: existing ? `COP: ${existing.item || "Item"} (₦${existing.amount ?? 0})` : undefined,
    snapshot: existing,
    user: user ? { id: user.id, email: user.email } : undefined,
    role: "owner",
  });

  revalidatePath(`/${tableName.replace('_ledger', '').replace('_', '-')}`);
}
