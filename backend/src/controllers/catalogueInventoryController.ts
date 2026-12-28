import { Response } from "express";
import { z } from "zod";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { AuthRequest } from "../middleware/auth";
import { HttpError } from "../middleware/errorHandler";
import { logAuditEvent } from "../services/auditService";
import { serializeCatalogueRow, serializeInventoryRow } from "../utils/serializers";

const verifyPinSchema = z.object({
  pin: z.string(),
});

const catalogueItemSchema = z.object({
  service_name: z.string().trim().min(1),
  cop_rate: z.coerce.number().nonnegative(),
});

const updateCatalogueSchema = z.object({
  services: z.array(catalogueItemSchema).min(1),
});

const saveStockLogSchema = z.object({
  date: z.string().min(1),
  opening_stock: z.string().nullable().optional().default(""),
  additional_notes: z.string().nullable().optional().default(""),
  closing_stock: z.string().nullable().optional().default(""),
});

export async function verifyCopPin(req: AuthRequest, res: Response): Promise<void> {
  const { pin } = verifyPinSchema.parse(req.body);
  const valid = Boolean(env.COP_SECRET_PIN && pin === env.COP_SECRET_PIN);
  res.json({ valid });
}

export async function getCatalogue(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const items = await prisma.publishingCatalogue.findMany({
    where: { organizationId: orgId, deletedAt: null },
    orderBy: { serviceName: "asc" },
  });
  res.json({ data: items.map(serializeCatalogueRow) });
}

export async function upsertCatalogue(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const { services } = updateCatalogueSchema.parse(req.body);

  const results = await prisma.$transaction(
    services.map((item) =>
      prisma.publishingCatalogue.upsert({
        where: {
          serviceName_organizationId: {
            serviceName: item.service_name,
            organizationId: orgId,
          },
        },
        update: {
          copRate: item.cop_rate,
          deletedAt: null,
          deletedBy: null,
        },
        create: {
          organizationId: orgId,
          serviceName: item.service_name,
          copRate: item.cop_rate,
        },
      })
    )
  );

  await logAuditEvent({
    organizationId: orgId,
    action: "UPDATE",
    entityType: "publishing_catalogue",
    entityId: orgId,
    entityTitle: `Catalogue Updated (${services.length} items)`,
    snapshot: services,
    user: req.user,
    role: "owner",
  });

  res.json({ data: results.map(serializeCatalogueRow) });
}

export async function deleteCatalogueItem(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const serviceName = decodeURIComponent(String(req.params.serviceName || "")).trim();
  if (!serviceName) {
    throw new HttpError(400, "Service name is required");
  }

  const existing = await prisma.publishingCatalogue.findFirst({
    where: { organizationId: orgId, serviceName, deletedAt: null },
  });
  if (!existing) {
    throw new HttpError(404, "Catalogue item not found");
  }

  await prisma.publishingCatalogue.update({
    where: { id: existing.id },
    data: {
      deletedAt: new Date(),
      deletedBy: req.user!.id,
    },
  });

  const snapshot = serializeCatalogueRow(existing);
  await logAuditEvent({
    organizationId: orgId,
    action: "DELETE",
    entityType: "publishing_catalogue",
    entityId: existing.id,
    entityTitle: `Catalogue Item: ${serviceName} (COP: ₦${existing.copRate})`,
    snapshot,
    user: req.user,
    role: "owner",
  });

  res.json({ success: true });
}

export async function getStockLogs(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const logs = await prisma.inventoryRecord.findMany({
    where: { organizationId: orgId, deletedAt: null },
    orderBy: { date: "desc" },
  });
  res.json({ data: logs.map(serializeInventoryRow) });
}

export async function saveStockLog(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const parsed = saveStockLogSchema.parse(req.body);

  const saved = await prisma.inventoryRecord.upsert({
    where: {
      date_organizationId: {
        date: parsed.date,
        organizationId: orgId,
      },
    },
    update: {
      openingStock: parsed.opening_stock ?? "",
      additionalNotes: parsed.additional_notes ?? "",
      closingStock: parsed.closing_stock ?? "",
      deletedAt: null,
      deletedBy: null,
    },
    create: {
      organizationId: orgId,
      date: parsed.date,
      openingStock: parsed.opening_stock ?? "",
      additionalNotes: parsed.additional_notes ?? "",
      closingStock: parsed.closing_stock ?? "",
    },
  });

  const serialized = serializeInventoryRow(saved);
  await logAuditEvent({
    organizationId: orgId,
    action: "UPDATE",
    entityType: "inventory_record",
    entityId: parsed.date,
    entityTitle: `Inventory Log: ${parsed.date}`,
    snapshot: serialized,
    user: req.user,
    role: req.orgContext!.role,
  });

  res.json({ data: serialized });
}
