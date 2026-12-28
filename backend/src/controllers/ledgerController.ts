import { Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { AuthRequest } from "../middleware/auth";
import { HttpError } from "../middleware/errorHandler";
import { logAuditEvent } from "../services/auditService";
import { serializeCopRow, serializeLedgerRow } from "../utils/serializers";

type LedgerSlug = "publishing" | "digital-prints";

const LEDGER_CONFIG: Record<
  LedgerSlug,
  { tableName: "publishing_ledger" | "digital_prints_ledger" }
> = {
  publishing: { tableName: "publishing_ledger" },
  "digital-prints": { tableName: "digital_prints_ledger" },
};

function resolveLedgerType(rawParam: unknown): {
  slug: LedgerSlug;
  tableName: "publishing_ledger" | "digital_prints_ledger";
} {
  const key = String(rawParam || "").toLowerCase();
  if (key === "publishing" || key === "publishing_ledger") {
    return { slug: "publishing", ...LEDGER_CONFIG.publishing };
  }
  if (key === "digital-prints" || key === "digital_prints_ledger") {
    return { slug: "digital-prints", ...LEDGER_CONFIG["digital-prints"] };
  }
  throw new HttpError(400, "Unsupported ledger type. Use 'publishing' or 'digital-prints'.");
}

const uuidSchema = z.string().uuid("Invalid entry ID");

const createLedgerEntrySchema = z.object({
  entryDate: z.string().optional(),
  entry_date: z.string().optional(),
  clientName: z.string().optional(),
  client_name: z.string().optional(),
  description: z.string().min(1),
  qty: z.coerce.number().nonnegative().optional().default(1),
  price: z.coerce.number().nonnegative().optional().default(0),
  balance: z.coerce.number().optional().default(0),
  expenses: z.coerce.number().optional(),
  paymentMethod: z.string().optional(),
  payment_method: z.string().optional(),
  deliveryMethod: z.string().optional(),
  delivery_method: z.string().optional(),
  note: z.string().optional(),
});

const updateLedgerEntrySchema = createLedgerEntrySchema.partial();

const createCopSchema = z.object({
  entryDate: z.string().optional(),
  entry_date: z.string().optional(),
  item: z.string().min(1),
  note: z.string().optional().default(""),
  amount: z.coerce.number().nonnegative(),
});

export async function listLedgerEntries(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const { slug } = resolveLedgerType(req.params.ledgerType);

  const rows =
    slug === "publishing"
      ? await prisma.publishingLedger.findMany({
          where: { organizationId: orgId, deletedAt: null },
          orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }],
        })
      : await prisma.digitalPrintsLedger.findMany({
          where: { organizationId: orgId, deletedAt: null },
          orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }],
        });

  res.json({ data: rows.map(serializeLedgerRow) });
}

export async function createLedgerEntry(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const { slug, tableName } = resolveLedgerType(req.params.ledgerType);
  const parsed = createLedgerEntrySchema.parse(req.body);

  const data = {
    organizationId: orgId,
    entryDate: parsed.entryDate ?? parsed.entry_date ?? null,
    clientName: parsed.clientName ?? parsed.client_name ?? "",
    description: parsed.description,
    qty: parsed.qty,
    price: parsed.price,
    balance: parsed.balance,
    paymentMethod: parsed.paymentMethod ?? parsed.payment_method ?? null,
    deliveryMethod: parsed.deliveryMethod ?? parsed.delivery_method ?? null,
    ...(parsed.expenses !== undefined ? { expenses: parsed.expenses } : {}),
    ...(parsed.note !== undefined ? { note: parsed.note } : {}),
  };

  const created =
    slug === "publishing"
      ? await prisma.publishingLedger.create({ data })
      : await prisma.digitalPrintsLedger.create({ data });

  const serialized = serializeLedgerRow(created);
  await logAuditEvent({
    organizationId: orgId,
    action: "CREATE",
    entityType: tableName,
    entityId: created.id,
    entityTitle: `${data.clientName || "Client"} - ${data.description || "Entry"} (₦${data.price ?? 0})`,
    snapshot: serialized,
    user: req.user,
    role: req.orgContext!.role,
  });

  res.status(201).json({ data: serialized });
}

export async function updateLedgerEntry(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const { slug, tableName } = resolveLedgerType(req.params.ledgerType);
  const id = uuidSchema.parse(req.params.id);
  const parsed = updateLedgerEntrySchema.parse(req.body);

  const existing =
    slug === "publishing"
      ? await prisma.publishingLedger.findFirst({
          where: { id, organizationId: orgId, deletedAt: null },
        })
      : await prisma.digitalPrintsLedger.findFirst({
          where: { id, organizationId: orgId, deletedAt: null },
        });

  if (!existing) {
    throw new HttpError(404, "Ledger entry not found");
  }

  const updateData = {
    ...((parsed.entryDate ?? parsed.entry_date) !== undefined && {
      entryDate: parsed.entryDate ?? parsed.entry_date,
    }),
    ...((parsed.clientName ?? parsed.client_name) !== undefined && {
      clientName: parsed.clientName ?? parsed.client_name,
    }),
    ...(parsed.description !== undefined && { description: parsed.description }),
    ...(parsed.qty !== undefined && { qty: parsed.qty }),
    ...(parsed.price !== undefined && { price: parsed.price }),
    ...(parsed.balance !== undefined && { balance: parsed.balance }),
    ...(parsed.expenses !== undefined && { expenses: parsed.expenses }),
    ...((parsed.paymentMethod ?? parsed.payment_method) !== undefined && {
      paymentMethod: parsed.paymentMethod ?? parsed.payment_method,
    }),
    ...((parsed.deliveryMethod ?? parsed.delivery_method) !== undefined && {
      deliveryMethod: parsed.deliveryMethod ?? parsed.delivery_method,
    }),
    ...(parsed.note !== undefined && { note: parsed.note }),
  };

  const updated =
    slug === "publishing"
      ? await prisma.publishingLedger.update({ where: { id }, data: updateData })
      : await prisma.digitalPrintsLedger.update({ where: { id }, data: updateData });

  const before = serializeLedgerRow(existing);
  const after = serializeLedgerRow(updated);
  await logAuditEvent({
    organizationId: orgId,
    action: "UPDATE",
    entityType: tableName,
    entityId: id,
    entityTitle: `${after.client_name || "Client"} - ${after.description || "Entry"}`,
    snapshot: { before, after },
    user: req.user,
    role: "owner",
  });

  res.json({ data: after });
}

export async function deleteLedgerEntry(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const { slug, tableName } = resolveLedgerType(req.params.ledgerType);
  const id = uuidSchema.parse(req.params.id);

  const existing =
    slug === "publishing"
      ? await prisma.publishingLedger.findFirst({
          where: { id, organizationId: orgId, deletedAt: null },
        })
      : await prisma.digitalPrintsLedger.findFirst({
          where: { id, organizationId: orgId, deletedAt: null },
        });

  if (!existing) {
    throw new HttpError(404, "Ledger entry not found");
  }

  const softDeleteData = { deletedAt: new Date(), deletedBy: req.user!.id };
  if (slug === "publishing") {
    await prisma.publishingLedger.update({ where: { id }, data: softDeleteData });
  } else {
    await prisma.digitalPrintsLedger.update({ where: { id }, data: softDeleteData });
  }

  const snapshot = serializeLedgerRow(existing);
  await logAuditEvent({
    organizationId: orgId,
    action: "DELETE",
    entityType: tableName,
    entityId: id,
    entityTitle: `${existing.clientName || "Client"} - ${existing.description || "Entry"} (₦${existing.price ?? 0})`,
    snapshot,
    user: req.user,
    role: "owner",
  });

  res.json({ success: true });
}

export async function listDigitalPrintsCop(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const rows = await prisma.digitalPrintsCop.findMany({
    where: { organizationId: orgId, deletedAt: null },
    orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }],
  });
  res.json({ data: rows.map(serializeCopRow) });
}

export async function createDigitalPrintsCop(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const parsed = createCopSchema.parse(req.body);

  const created = await prisma.digitalPrintsCop.create({
    data: {
      organizationId: orgId,
      entryDate: parsed.entryDate ?? parsed.entry_date ?? null,
      item: parsed.item,
      note: parsed.note,
      amount: parsed.amount,
    },
  });

  const serialized = serializeCopRow(created);
  await logAuditEvent({
    organizationId: orgId,
    action: "CREATE",
    entityType: "digital_prints_cop",
    entityId: created.id,
    entityTitle: `COP: ${parsed.item} (₦${parsed.amount})`,
    snapshot: serialized,
    user: req.user,
    role: req.orgContext!.role,
  });

  res.status(201).json({ data: serialized });
}

export async function deleteDigitalPrintsCop(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const id = uuidSchema.parse(req.params.id);

  const existing = await prisma.digitalPrintsCop.findFirst({
    where: { id, organizationId: orgId, deletedAt: null },
  });
  if (!existing) {
    throw new HttpError(404, "COP entry not found");
  }

  await prisma.digitalPrintsCop.update({
    where: { id },
    data: {
      deletedAt: new Date(),
      deletedBy: req.user!.id,
    },
  });

  const snapshot = serializeCopRow(existing);
  await logAuditEvent({
    organizationId: orgId,
    action: "DELETE",
    entityType: "digital_prints_cop",
    entityId: id,
    entityTitle: `COP: ${existing.item || "Item"} (₦${existing.amount ?? 0})`,
    snapshot,
    user: req.user,
    role: "owner",
  });

  res.json({ success: true });
}
