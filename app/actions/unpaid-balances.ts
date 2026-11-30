"use server";

import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { logAuditEvent } from "@/utils/audit";

export interface UnpaidEntry {
  id: string;
  ledger: "publishing_ledger" | "digital_prints_ledger";
  ledgerTitle: string;
  entry_date: string | null;
  client_name: string;
  description: string;
  qty: number;
  price: number;
  balance: number;
  payment_method: string | null;
  delivery_method: string | null;
  note: string | null;
  created_at: string;
  daysOld: number;
}

export interface ClientDebtSummary {
  client_name: string;
  total_balance: number;
  total_orders: number;
  oldest_entry_date: string | null;
  entries: UnpaidEntry[];
}

export interface UnpaidBalanceData {
  entries: UnpaidEntry[];
  clientGroups: ClientDebtSummary[];
  totalOutstanding: number;
  totalDebtors: number;
  aging: {
    under30Days: number;
    days30to60: number;
    over60Days: number;
  };
}

export async function getUnpaidBalances(): Promise<UnpaidBalanceData> {
  const supabase = await createClient();
  const cookieStore = await cookies();
  const orgId = cookieStore.get("current_org_id")?.value;

  if (!orgId) {
    throw new Error("No organization selected");
  }

  // Fetch from both ledgers with balance > 0 and deleted_at IS NULL
  const [pubRes, digRes] = await Promise.all([
    supabase
      .from("publishing_ledger")
      .select("*")
      .eq("organization_id", orgId)
      .is("deleted_at", null)
      .gt("balance", 0)
      .order("entry_date", { ascending: false }),
    supabase
      .from("digital_prints_ledger")
      .select("*")
      .eq("organization_id", orgId)
      .is("deleted_at", null)
      .gt("balance", 0)
      .order("entry_date", { ascending: false }),
  ]);

  if (pubRes.error) console.error("Error fetching publishing unpaid:", pubRes.error);
  if (digRes.error) console.error("Error fetching digital prints unpaid:", digRes.error);

  const now = new Date();

  const calculateDaysOld = (dateStr: string | null, createdStr: string) => {
    const target = new Date(dateStr || createdStr);
    const diffTime = Math.abs(now.getTime() - target.getTime());
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  const pubEntries: UnpaidEntry[] = (pubRes.data || []).map((row) => ({
    ...row,
    ledger: "publishing_ledger",
    ledgerTitle: "Fixed Cost Product",
    balance: Number(row.balance || 0),
    price: Number(row.price || 0),
    qty: Number(row.qty || 1),
    daysOld: calculateDaysOld(row.entry_date, row.created_at),
  }));

  const digEntries: UnpaidEntry[] = (digRes.data || []).map((row) => ({
    ...row,
    ledger: "digital_prints_ledger",
    ledgerTitle: "Non-Fixed Cost Product",
    balance: Number(row.balance || 0),
    price: Number(row.price || 0),
    qty: Number(row.qty || 1),
    daysOld: calculateDaysOld(row.entry_date, row.created_at),
  }));

  const allEntries = [...pubEntries, ...digEntries].sort(
    (a, b) => b.balance - a.balance
  );

  let totalOutstanding = 0;
  let under30Days = 0;
  let days30to60 = 0;
  let over60Days = 0;

  const clientMap: Record<string, UnpaidEntry[]> = {};

  allEntries.forEach((entry) => {
    totalOutstanding += entry.balance;

    if (entry.daysOld <= 30) {
      under30Days += entry.balance;
    } else if (entry.daysOld <= 60) {
      days30to60 += entry.balance;
    } else {
      over60Days += entry.balance;
    }

    const cName = entry.client_name?.trim() || "Unknown Client";
    if (!clientMap[cName]) clientMap[cName] = [];
    clientMap[cName].push(entry);
  });

  const clientGroups: ClientDebtSummary[] = Object.entries(clientMap)
    .map(([client_name, entries]) => {
      const total_balance = entries.reduce((s, e) => s + e.balance, 0);
      const dates = entries
        .map((e) => e.entry_date || e.created_at)
        .sort((a, b) => a.localeCompare(b));
      return {
        client_name,
        total_balance,
        total_orders: entries.length,
        oldest_entry_date: dates[0] || null,
        entries,
      };
    })
    .sort((a, b) => b.total_balance - a.total_balance);

  return {
    entries: allEntries,
    clientGroups,
    totalOutstanding,
    totalDebtors: clientGroups.length,
    aging: {
      under30Days,
      days30to60,
      over60Days,
    },
  };
}

export async function recordDebtPayment(data: {
  ledger: "publishing_ledger" | "digital_prints_ledger";
  id: string;
  amountPaid: number;
  note?: string;
}) {
  const supabase = await createClient();
  const cookieStore = await cookies();
  const orgId = cookieStore.get("current_org_id")?.value;
  if (!orgId) throw new Error("No organization selected");

  const { data: { user } } = await supabase.auth.getUser();

  // 1. Get existing entry
  const { data: existing, error: fetchErr } = await supabase
    .from(data.ledger)
    .select("*")
    .eq("id", data.id)
    .eq("organization_id", orgId)
    .single();

  if (fetchErr || !existing) {
    throw new Error("Entry not found");
  }

  const currentBalance = Number(existing.balance || 0);
  const newBalance = Math.max(0, currentBalance - Number(data.amountPaid));
  
  const updatedNote = data.note
    ? `${existing.note ? existing.note + " | " : ""}Paid ₦${data.amountPaid.toLocaleString()} on ${new Date().toLocaleDateString("en-GB")}: ${data.note}`
    : existing.note;

  // 2. Update balance
  const { error: updateErr } = await supabase
    .from(data.ledger)
    .update({
      balance: newBalance,
      note: updatedNote,
    })
    .eq("id", data.id)
    .eq("organization_id", orgId);

  if (updateErr) {
    throw new Error("Failed to record payment: " + updateErr.message);
  }

  // 3. Log audit event
  await logAuditEvent({
    organizationId: orgId,
    action: "UPDATE",
    entityType: data.ledger,
    entityId: data.id,
    entityTitle: `Payment of ₦${data.amountPaid.toLocaleString()} for ${existing.client_name || "Client"} (Remaining Balance: ₦${newBalance.toLocaleString()})`,
    snapshot: {
      previous_balance: currentBalance,
      amount_paid: data.amountPaid,
      new_balance: newBalance,
      client_name: existing.client_name,
      description: existing.description,
    },
    user: user ? { id: user.id, email: user.email } : undefined,
  });

  revalidatePath("/unpaid-balances");
  revalidatePath(`/${data.ledger.replace("_ledger", "").replace("_", "-")}`);
  revalidatePath("/");

  return { success: true, newBalance };
}
