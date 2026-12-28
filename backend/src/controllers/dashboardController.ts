import { Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { AuthRequest } from "../middleware/auth";
import {
  serializeCopRow,
  serializeExpenseRow,
  serializeIncomeRow,
  serializeInventoryRow,
  serializeLedgerRow,
} from "../utils/serializers";

const summaryQuerySchema = z.object({
  from: z.string().min(1),
  to: z.string().min(1),
});

function toIsoDate(dateStr: string | null, createdAt: Date | null): string {
  if (dateStr) return dateStr;
  return (createdAt ?? new Date()).toISOString().split("T")[0];
}

function getMondayDayIndex(dateStr: string): number {
  const dayIndex = new Date(dateStr).getDay();
  return dayIndex === 0 ? 6 : dayIndex - 1;
}

export async function getDashboardStats(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;

  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const startOfWeek = new Date(now.setHours(0, 0, 0, 0));
  startOfWeek.setDate(diff);
  const startStr = startOfWeek.toISOString().split("T")[0];

  const startOfPrevWeek = new Date(startOfWeek);
  startOfPrevWeek.setDate(startOfPrevWeek.getDate() - 7);
  const startPrevStr = startOfPrevWeek.toISOString().split("T")[0];
  const startPrevDate = new Date(startPrevStr);

  const endOfPrevWeek = new Date(startOfWeek);
  endOfPrevWeek.setDate(endOfPrevWeek.getDate() - 1);
  const endPrevStr = endOfPrevWeek.toISOString().split("T")[0];

  const dateFilter = {
    OR: [
      { entryDate: { gte: startPrevStr } },
      { entryDate: null, createdAt: { gte: startPrevDate } },
    ],
  };

  const [catalogue, pubSales, digSales, digCop, expenses, income] = await Promise.all([
    prisma.publishingCatalogue.findMany({
      where: { organizationId: orgId, deletedAt: null },
    }),
    prisma.publishingLedger.findMany({
      where: { organizationId: orgId, deletedAt: null, ...dateFilter },
    }),
    prisma.digitalPrintsLedger.findMany({
      where: { organizationId: orgId, deletedAt: null, ...dateFilter },
    }),
    prisma.digitalPrintsCop.findMany({
      where: { organizationId: orgId, deletedAt: null, ...dateFilter },
    }),
    prisma.companyExpense.findMany({
      where: { organizationId: orgId, deletedAt: null, ...dateFilter },
    }),
    prisma.companyIncome.findMany({
      where: { organizationId: orgId, deletedAt: null, ...dateFilter },
    }),
  ]);

  const catMap = catalogue.reduce<Record<string, number>>((acc, item) => {
    acc[item.serviceName] = item.copRate;
    return acc;
  }, {});

  let totalRev = 0,
    totalCop = 0,
    totalExp = 0,
    totalInc = 0;
  let prevRev = 0,
    prevCop = 0,
    prevExp = 0,
    prevInc = 0;

  const chartData = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((name) => ({
    name,
    Revenue: 0,
    Expenses: 0,
  }));

  const recentRecords: Array<{
    id: string;
    description: string;
    date: string;
    amount: number;
    type: "income" | "expense";
  }> = [];
  const expCategoryMap: Record<string, number> = {};

  for (const s of pubSales) {
    const dStr = toIsoDate(s.entryDate, s.createdAt);
    const rev = Number(s.price || 0);
    const cop = (s.description ? catMap[s.description] || 0 : 0) * Number(s.qty || 0);
    const exp = Number(s.expenses || 0);

    if (dStr >= startStr) {
      totalRev += rev;
      totalCop += cop;
      totalExp += exp;
      const idx = getMondayDayIndex(dStr);
      if (idx >= 0 && idx < 7) {
        chartData[idx].Revenue += rev;
        chartData[idx].Expenses += exp;
      }
      if (rev > 0) {
        recentRecords.push({
          id: s.id,
          description: s.description || "Publishing sale",
          date: dStr,
          amount: rev,
          type: "income",
        });
      }
    } else if (dStr >= startPrevStr && dStr <= endPrevStr) {
      prevRev += rev;
      prevCop += cop;
      prevExp += exp;
    }
  }

  for (const s of digSales) {
    const dStr = toIsoDate(s.entryDate, s.createdAt);
    const rev = Number(s.price || 0);
    const exp = Number(s.expenses || 0);

    if (dStr >= startStr) {
      totalRev += rev;
      totalExp += exp;
      const idx = getMondayDayIndex(dStr);
      if (idx >= 0 && idx < 7) {
        chartData[idx].Revenue += rev;
        chartData[idx].Expenses += exp;
      }
      if (rev > 0) {
        recentRecords.push({
          id: s.id,
          description: s.description || "Digital print sale",
          date: dStr,
          amount: rev,
          type: "income",
        });
      }
    } else if (dStr >= startPrevStr && dStr <= endPrevStr) {
      prevRev += rev;
      prevExp += exp;
    }
  }

  for (const c of digCop) {
    const dStr = toIsoDate(c.entryDate, c.createdAt);
    const amt = Number(c.amount || 0);
    if (dStr >= startStr) totalCop += amt;
    else if (dStr >= startPrevStr && dStr <= endPrevStr) prevCop += amt;
  }

  for (const e of expenses) {
    const dStr = toIsoDate(e.entryDate, e.createdAt);
    const amt = Number(e.amount || 0);
    if (dStr >= startStr) {
      totalExp += amt;
      const idx = getMondayDayIndex(dStr);
      if (idx >= 0 && idx < 7) chartData[idx].Expenses += amt;
      const cat = e.category || e.description || "Other";
      expCategoryMap[cat] = (expCategoryMap[cat] || 0) + amt;
      recentRecords.push({
        id: e.id,
        description: e.description || "Expense",
        date: dStr,
        amount: amt,
        type: "expense",
      });
    } else if (dStr >= startPrevStr && dStr <= endPrevStr) {
      prevExp += amt;
    }
  }

  for (const inc of income) {
    const dStr = toIsoDate(inc.entryDate, inc.createdAt);
    const amt = Number(inc.amount || 0);
    if (dStr >= startStr) {
      totalInc += amt;
      const idx = getMondayDayIndex(dStr);
      if (idx >= 0 && idx < 7) chartData[idx].Revenue += amt;
      recentRecords.push({
        id: inc.id,
        description: inc.description || "Income",
        date: dStr,
        amount: amt,
        type: "income",
      });
    } else if (dStr >= startPrevStr && dStr <= endPrevStr) {
      prevInc += amt;
    }
  }

  recentRecords.sort((a, b) => b.date.localeCompare(a.date));

  const expenseCategories = Object.entries(expCategoryMap)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  res.json({
    totalRev,
    totalCop,
    totalExp,
    totalInc,
    prevRev,
    prevCop,
    prevExp,
    prevInc,
    startStr,
    chartData,
    recentRecords: recentRecords.slice(0, 8),
    expenseCategories,
  });
}

export async function getGlobalSummary(req: AuthRequest, res: Response): Promise<void> {
  const orgId = req.orgContext!.orgId;
  const { from, to } = summaryQuerySchema.parse(req.query);

  const [catData, pubSales, digSales, digCops, stockLogs, expenses, income] = await Promise.all([
    prisma.publishingCatalogue.findMany({
      where: { organizationId: orgId, deletedAt: null },
    }),
    prisma.publishingLedger.findMany({
      where: {
        organizationId: orgId,
        deletedAt: null,
        entryDate: { gte: from, lte: to },
      },
    }),
    prisma.digitalPrintsLedger.findMany({
      where: {
        organizationId: orgId,
        deletedAt: null,
        entryDate: { gte: from, lte: to },
      },
    }),
    prisma.digitalPrintsCop.findMany({
      where: {
        organizationId: orgId,
        deletedAt: null,
        entryDate: { gte: from, lte: to },
      },
    }),
    prisma.inventoryRecord.findMany({
      where: {
        organizationId: orgId,
        deletedAt: null,
        date: { gte: from, lte: to },
      },
    }),
    prisma.companyExpense.findMany({
      where: {
        organizationId: orgId,
        deletedAt: null,
        entryDate: { gte: from, lte: to },
      },
    }),
    prisma.companyIncome.findMany({
      where: {
        organizationId: orgId,
        deletedAt: null,
        entryDate: { gte: from, lte: to },
      },
    }),
  ]);

  const catalogue = catData.reduce<Record<string, { cop: number }>>((acc, c) => {
    acc[c.serviceName] = { cop: c.copRate };
    return acc;
  }, {});

  const allSales = [
    ...pubSales.map((s) => ({ ...serializeLedgerRow(s), ledger: "publishing_ledger" })),
    ...digSales.map((s) => ({ ...serializeLedgerRow(s), ledger: "digital_prints_ledger" })),
  ];

  const allCops: Array<Record<string, unknown>> = digCops.map((c) => ({
    ...serializeCopRow(c),
    ledger: "digital_prints_ledger",
  }));

  for (const s of allSales) {
    if (s.ledger === "publishing_ledger" && s.description) {
      const unitCop = catalogue[s.description]?.cop || 0;
      if (unitCop > 0) {
        allCops.push({
          entry_date: s.entry_date,
          item: s.description,
          amount: unitCop * (Number(s.qty) || 1),
          note: `Calculated from ${s.qty} unit(s)`,
          ledger: "publishing_ledger",
        });
      }
    }
  }

  res.json({
    allSales,
    allCops,
    allExpenses: expenses.map(serializeExpenseRow),
    allIncome: income.map(serializeIncomeRow),
    allStockLogs: stockLogs.map(serializeInventoryRow),
  });
}
