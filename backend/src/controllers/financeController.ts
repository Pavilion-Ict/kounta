import { Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { AuthRequest } from "../middleware/auth";
import { HttpError } from "../middleware/errorHandler";
import { logAuditEvent } from "../services/auditService";
import { serializeExpenseRow, serializeIncomeRow } from "../utils/serializers";

const uuidParamSchema = z.string().uuid("Invalid record ID");

const createExpenseSchema = z.object({
  entry_date: z.string().min(1),
  category: z.string().min(1),
  description: z.string().optional().default(""),
  amount: z.coerce.number().nonnegative(),
});

const createIncomeSchema = z.object({
  entry_date: z.string().min(1),
  source: z.string().min(1),
  description: z.string().optional().default(""),
  amount: z.coerce.number().nonnegative(),
});

export async function listExpenses(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const rows = await prisma.companyExpense.findMany({
    where: { organizationId: orgId, deletedAt: null },
    orderBy: [{ createdAt: "desc" }],
  });
  res.json({ data: rows.map(serializeExpenseRow) });
}

export async function createExpense(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const parsed = createExpenseSchema.parse(req.body);

  const created = await prisma.companyExpense.create({
    data: {
      organizationId: orgId,
      entryDate: parsed.entry_date,
      category: parsed.category,
      description: parsed.description,
      amount: parsed.amount,
    },
  });

  const serialized = serializeExpenseRow(created);
  await logAuditEvent({
    organizationId: orgId,
    action: "CREATE",
    entityType: "company_expenses",
    entityId: created.id,
    entityTitle: `Expense: ${parsed.category} - ${parsed.description} (₦${parsed.amount})`,
    snapshot: serialized,
    user: req.user,
    role: req.orgContext!.role,
  });

  res.status(201).json({ data: serialized });
}

export async function deleteExpense(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const id = uuidParamSchema.parse(req.params.id);

  const existing = await prisma.companyExpense.findFirst({
    where: { id, organizationId: orgId, deletedAt: null },
  });
  if (!existing) {
    throw new HttpError(404, "Expense record not found");
  }

  await prisma.companyExpense.update({
    where: { id },
    data: {
      deletedAt: new Date(),
      deletedBy: req.user!.id,
    },
  });

  const snapshot = serializeExpenseRow(existing);
  await logAuditEvent({
    organizationId: orgId,
    action: "DELETE",
    entityType: "company_expenses",
    entityId: id,
    entityTitle: `Expense: ${existing.category || ""} - ${existing.description || ""} (₦${existing.amount ?? 0})`,
    snapshot,
    user: req.user,
    role: "owner",
  });

  res.json({ success: true });
}

export async function listIncome(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const rows = await prisma.companyIncome.findMany({
    where: { organizationId: orgId, deletedAt: null },
    orderBy: [{ createdAt: "desc" }],
  });
  res.json({ data: rows.map(serializeIncomeRow) });
}

export async function createIncome(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const parsed = createIncomeSchema.parse(req.body);

  const created = await prisma.companyIncome.create({
    data: {
      organizationId: orgId,
      entryDate: parsed.entry_date,
      source: parsed.source,
      description: parsed.description,
      amount: parsed.amount,
    },
  });

  const serialized = serializeIncomeRow(created);
  await logAuditEvent({
    organizationId: orgId,
    action: "CREATE",
    entityType: "company_income",
    entityId: created.id,
    entityTitle: `Income: ${parsed.source} - ${parsed.description} (₦${parsed.amount})`,
    snapshot: serialized,
    user: req.user,
    role: req.orgContext!.role,
  });

  res.status(201).json({ data: serialized });
}

export async function deleteIncome(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const id = uuidParamSchema.parse(req.params.id);

  const existing = await prisma.companyIncome.findFirst({
    where: { id, organizationId: orgId, deletedAt: null },
  });
  if (!existing) {
    throw new HttpError(404, "Income record not found");
  }

  await prisma.companyIncome.update({
    where: { id },
    data: {
      deletedAt: new Date(),
      deletedBy: req.user!.id,
    },
  });

  const snapshot = serializeIncomeRow(existing);
  await logAuditEvent({
    organizationId: orgId,
    action: "DELETE",
    entityType: "company_income",
    entityId: id,
    entityTitle: `Income: ${existing.source || ""} - ${existing.description || ""} (₦${existing.amount ?? 0})`,
    snapshot,
    user: req.user,
    role: "owner",
  });

  res.json({ success: true });
}
