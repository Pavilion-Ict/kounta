import { Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { AuthRequest } from "../middleware/auth";
import { HttpError } from "../middleware/errorHandler";
import { logAuditEvent } from "../services/auditService";

const recordPaymentSchema = z.object({
  ledger: z.enum(["publishing_ledger", "digital_prints_ledger"]),
  id: z.string().uuid(),
  amountPaid: z.coerce.number().positive(),
  note: z.string().optional(),
});

interface UnpaidEntry {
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

export async function getUnpaidBalances(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;

  const [pubRows, digRows] = await Promise.all([
    prisma.publishingLedger.findMany({
      where: { organizationId: orgId, deletedAt: null, balance: { gt: 0 } },
      orderBy: { entryDate: "desc" },
    }),
    prisma.digitalPrintsLedger.findMany({
      where: { organizationId: orgId, deletedAt: null, balance: { gt: 0 } },
      orderBy: { entryDate: "desc" },
    }),
  ]);

  const now = new Date();
  const calculateDaysOld = (dateStr: string | null, createdAt: Date | null) => {
    const target = dateStr ? new Date(dateStr) : createdAt ?? now;
    const diffTime = Math.abs(now.getTime() - target.getTime());
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  const mapRow = (
    row: (typeof pubRows)[number],
    ledger: "publishing_ledger" | "digital_prints_ledger",
    ledgerTitle: string
  ): UnpaidEntry => {
    const createdStr = (row.createdAt ?? now).toISOString();
    return {
      id: row.id,
      ledger,
      ledgerTitle,
      entry_date: row.entryDate,
      client_name: row.clientName || "",
      description: row.description || "",
      qty: Number(row.qty || 1),
      price: Number(row.price || 0),
      balance: Number(row.balance || 0),
      payment_method: row.paymentMethod,
      delivery_method: row.deliveryMethod,
      note: row.note,
      created_at: createdStr,
      daysOld: calculateDaysOld(row.entryDate, row.createdAt),
    };
  };

  const allEntries = [
    ...pubRows.map((r) => mapRow(r, "publishing_ledger", "Fixed Cost Product")),
    ...digRows.map((r) => mapRow(r, "digital_prints_ledger", "Non-Fixed Cost Product")),
  ].sort((a, b) => b.balance - a.balance);

  let totalOutstanding = 0;
  let under30Days = 0;
  let days30to60 = 0;
  let over60Days = 0;
  const clientMap: Record<string, UnpaidEntry[]> = {};

  for (const entry of allEntries) {
    totalOutstanding += entry.balance;
    if (entry.daysOld <= 30) under30Days += entry.balance;
    else if (entry.daysOld <= 60) days30to60 += entry.balance;
    else over60Days += entry.balance;

    const cName = entry.client_name.trim() || "Unknown Client";
    if (!clientMap[cName]) clientMap[cName] = [];
    clientMap[cName].push(entry);
  }

  const clientGroups = Object.entries(clientMap)
    .map(([client_name, entries]) => {
      const total_balance = entries.reduce((sum, e) => sum + e.balance, 0);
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

  res.json({
    entries: allEntries,
    clientGroups,
    totalOutstanding,
    totalDebtors: clientGroups.length,
    aging: { under30Days, days30to60, over60Days },
  });
}

export async function recordDebtPayment(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const parsed = recordPaymentSchema.parse(req.body);

  const existing =
    parsed.ledger === "publishing_ledger"
      ? await prisma.publishingLedger.findFirst({
          where: { id: parsed.id, organizationId: orgId, deletedAt: null },
        })
      : await prisma.digitalPrintsLedger.findFirst({
          where: { id: parsed.id, organizationId: orgId, deletedAt: null },
        });

  if (!existing) {
    throw new HttpError(404, "Ledger entry not found");
  }

  const currentBalance = Number(existing.balance || 0);
  const newBalance = Math.max(0, currentBalance - parsed.amountPaid);

  const updatedNote = parsed.note
    ? `${existing.note ? `${existing.note} | ` : ""}Paid ₦${parsed.amountPaid.toLocaleString()} on ${new Date().toLocaleDateString("en-GB")}: ${parsed.note}`
    : existing.note;

  if (parsed.ledger === "publishing_ledger") {
    await prisma.publishingLedger.update({
      where: { id: parsed.id },
      data: { balance: newBalance, note: updatedNote },
    });
  } else {
    await prisma.digitalPrintsLedger.update({
      where: { id: parsed.id },
      data: { balance: newBalance, note: updatedNote },
    });
  }

  await logAuditEvent({
    organizationId: orgId,
    action: "UPDATE",
    entityType: parsed.ledger,
    entityId: parsed.id,
    entityTitle: `Payment of ₦${parsed.amountPaid.toLocaleString()} for ${existing.clientName || "Client"} (Remaining Balance: ₦${newBalance.toLocaleString()})`,
    snapshot: {
      previous_balance: currentBalance,
      amount_paid: parsed.amountPaid,
      new_balance: newBalance,
      client_name: existing.clientName,
      description: existing.description,
    },
    user: req.user,
    role: req.orgContext!.role,
  });

  res.json({ success: true, newBalance });
}
