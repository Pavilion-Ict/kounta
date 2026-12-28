import {
  AuditLog,
  CompanyExpense,
  CompanyIncome,
  DigitalPrintsCop,
  DigitalPrintsLedger,
  InventoryRecord,
  PublishingCatalogue,
  PublishingLedger,
} from "@prisma/client";

type LedgerRow = PublishingLedger | DigitalPrintsLedger;

/** Maps a Prisma ledger row to the snake_case shape used across Kounta. */
export function serializeLedgerRow(row: LedgerRow) {
  return {
    id: row.id,
    organization_id: row.organizationId,
    entry_date: row.entryDate,
    client_name: row.clientName,
    description: row.description,
    qty: row.qty,
    price: row.price,
    balance: row.balance,
    expenses: row.expenses,
    payment_method: row.paymentMethod,
    delivery_method: row.deliveryMethod,
    note: row.note,
    created_at: row.createdAt ? row.createdAt.toISOString() : null,
    deleted_at: row.deletedAt ? row.deletedAt.toISOString() : null,
    deleted_by: row.deletedBy,
  };
}

export function serializeCopRow(row: DigitalPrintsCop) {
  return {
    id: row.id,
    organization_id: row.organizationId,
    entry_date: row.entryDate,
    item: row.item,
    note: row.note,
    amount: row.amount,
    created_at: row.createdAt ? row.createdAt.toISOString() : null,
    deleted_at: row.deletedAt ? row.deletedAt.toISOString() : null,
    deleted_by: row.deletedBy,
  };
}

export function serializeExpenseRow(row: CompanyExpense) {
  return {
    id: row.id,
    organization_id: row.organizationId,
    entry_date: row.entryDate,
    category: row.category,
    description: row.description,
    amount: row.amount,
    created_at: row.createdAt ? row.createdAt.toISOString() : null,
    deleted_at: row.deletedAt ? row.deletedAt.toISOString() : null,
    deleted_by: row.deletedBy,
  };
}

export function serializeIncomeRow(row: CompanyIncome) {
  return {
    id: row.id,
    organization_id: row.organizationId,
    entry_date: row.entryDate,
    source: row.source,
    description: row.description,
    amount: row.amount,
    created_at: row.createdAt ? row.createdAt.toISOString() : null,
    deleted_at: row.deletedAt ? row.deletedAt.toISOString() : null,
    deleted_by: row.deletedBy,
  };
}

export function serializeCatalogueRow(row: PublishingCatalogue) {
  return {
    id: row.id,
    organization_id: row.organizationId,
    service_name: row.serviceName,
    cop_rate: row.copRate,
    created_at: row.createdAt ? row.createdAt.toISOString() : null,
    deleted_at: row.deletedAt ? row.deletedAt.toISOString() : null,
    deleted_by: row.deletedBy,
  };
}

export function serializeInventoryRow(row: InventoryRecord) {
  return {
    id: row.id,
    organization_id: row.organizationId,
    date: row.date,
    opening_stock: row.openingStock,
    additional_notes: row.additionalNotes,
    closing_stock: row.closingStock,
    created_at: row.createdAt ? row.createdAt.toISOString() : null,
    deleted_at: row.deletedAt ? row.deletedAt.toISOString() : null,
    deleted_by: row.deletedBy,
  };
}

export function serializeAuditLogRow(row: AuditLog) {
  return {
    id: row.id,
    organization_id: row.organizationId,
    user_id: row.userId,
    user_email: row.userEmail,
    user_role: row.userRole,
    action: row.action,
    entity_type: row.entityType,
    entity_id: row.entityId,
    entity_title: row.entityTitle,
    snapshot: row.snapshot,
    created_at: row.createdAt ? row.createdAt.toISOString() : null,
  };
}
