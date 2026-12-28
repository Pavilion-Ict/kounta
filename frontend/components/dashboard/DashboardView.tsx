"use client";

import { useState } from "react";
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Download, Inbox, Plus, FileSpreadsheet, FileText } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { formatCompactCurrency, formatCurrency } from "@/lib/format";
import { apiFetch } from "@/lib/apiClient";
import { exportGlobalSummaryPDF } from "@/lib/pdfUtils";
import { downloadCSV, downloadExcel } from "@/lib/exportUtils";

type ChartPoint = { name: string; revenue: number; expenses: number };

export type DashboardData = {
  totalRev: number;
  totalCop: number;
  totalExp: number;
  totalInc: number;
  prevRev: number;
  prevCop: number;
  prevExp: number;
  prevInc: number;
  startStr: string;
  chartData: { name: string; Revenue: number; Expenses: number }[];
  recentRecords: {
    id: string;
    description: string;
    date: string;
    amount: number;
    type: "income" | "expense";
  }[];
  expenseCategories: { name: string; amount: number }[];
};

function getDelta(curr: number, prev: number): number | null {
  if (prev === 0 && curr === 0) return null;
  if (prev === 0) return 100;
  return ((curr - prev) / Math.abs(prev)) * 100;
}

export default function DashboardView({ data }: { data: DashboardData }) {
  const [exportLoading, setExportLoading] = useState(false);
  const [exportFrom, setExportFrom] = useState(data.startStr);
  const [exportTo, setExportTo] = useState(new Date().toISOString().split("T")[0]);
  const [showExport, setShowExport] = useState(false);

  const grossProfit = data.totalRev + data.totalInc - data.totalCop;
  const netProfit = data.totalRev - data.totalCop - data.totalExp + data.totalInc;
  const prevGross = data.prevRev + data.prevInc - data.prevCop;
  const prevNet = data.prevRev - data.prevCop - data.prevExp + data.prevInc;

  const chartData: ChartPoint[] = data.chartData.map((d) => ({
    name: d.name,
    revenue: d.Revenue,
    expenses: d.Expenses,
  }));

  const hasData =
    data.totalRev > 0 ||
    data.totalExp > 0 ||
    data.totalInc > 0 ||
    data.totalCop > 0 ||
    data.recentRecords.length > 0;

  const maxCategory = Math.max(
    ...data.expenseCategories.map((c) => c.amount),
    1
  );

  const handleExport = async (format: "pdf" | "xlsx" | "csv" = "pdf") => {
    setExportLoading(true);
    try {
      const params = new URLSearchParams({ from: exportFrom, to: exportTo });
      const res = await apiFetch<{
        allSales: any[];
        allCops: any[];
        allExpenses: any[];
        allIncome: any[];
        allStockLogs: any[];
      }>(`/dashboard/summary?${params.toString()}`);
      const LEDGERS = [
        { key: "publishing_ledger", title: "Fixed Cost Product" },
        { key: "digital_prints_ledger", title: "Non-Fixed Cost Product" },
      ];
      const ledgersData = LEDGERS.map(({ key, title }) => {
        const inRange = res.allSales.filter((r: any) => r.ledger === key);
        const copInRange = res.allCops.filter((r: any) => r.ledger === key);
        const stockLogsInRange =
          key === "publishing_ledger"
            ? (res.allStockLogs || []).filter((s: any) => {
                const d = s.date || s.created_at?.split("T")[0];
                return d >= exportFrom && d <= exportTo;
              })
            : [];
        const byDateMap: Record<string, any[]> = {};
        inRange.forEach((r: any) => {
          const d = r.entry_date || r.created_at.split("T")[0];
          if (!byDateMap[d]) byDateMap[d] = [];
          byDateMap[d].push(r);
        });
        stockLogsInRange.forEach((s: any) => {
          const d = s.date || s.created_at?.split("T")[0];
          if (!byDateMap[d]) byDateMap[d] = [];
        });
        const byDate = Object.entries(byDateMap).sort((a, b) =>
          b[0].localeCompare(a[0])
        );
        let totalRevenue = 0;
        inRange.forEach((r: any) => {
          if (
            key === "publishing_ledger" ||
            key === "digital_prints_ledger"
          ) {
            totalRevenue += Number(r.price || 0);
          } else {
            totalRevenue += Number(r.qty || 1) * Number(r.price || 0);
          }
        });
        const totalCop = copInRange.reduce(
          (s: number, r: any) => s + Number(r.amount),
          0
        );
        return {
          title,
          byDate,
          inRange,
          totalRevenue,
          totalCop,
          netProfit: totalRevenue - totalCop,
          copRows: copInRange,
          stockLogs: stockLogsInRange,
        };
      }).filter(
        (l) =>
          l.inRange.length > 0 || l.copRows.length > 0 || l.stockLogs.length > 0
      );
      if (
        ledgersData.length === 0 &&
        res.allExpenses.length === 0 &&
        res.allIncome.length === 0
      ) {
        alert("No records found in this date range.");
        return;
      }

      if (format === "pdf") {
        exportGlobalSummaryPDF({
          ledgers: ledgersData,
          allExpenses: res.allExpenses,
          allIncome: res.allIncome,
          from: exportFrom,
          to: exportTo,
        });
        return;
      }

      if (format === "csv") {
        const headers = [
          "Date",
          "Ledger",
          "Client Name",
          "Description",
          "Quantity",
          "Price (₦)",
          "Balance (₦)",
          "Payment Method",
          "Delivery Method",
          "Notes",
        ];
        const rows = res.allSales.map((s: any) => [
          s.entry_date || "",
          s.ledger === "publishing_ledger"
            ? "Fixed Cost Product"
            : "Non-Fixed Cost Product",
          s.client_name || "",
          s.description || "",
          Number(s.qty || 1),
          Number(s.price || 0),
          Number(s.balance || 0),
          s.payment_method || "",
          s.delivery_method || "",
          s.note || "",
        ]);
        downloadCSV(`Global_Sales_Summary_${exportFrom}_to_${exportTo}`, headers, rows);
        return;
      }

      if (format === "xlsx") {
        let totalRev = 0, totalCop = 0;
        ledgersData.forEach((l) => {
          totalRev += l.totalRevenue;
          totalCop += l.totalCop;
        });
        const totalExp = res.allExpenses.reduce((s: number, e: any) => s + Number(e.amount || 0), 0);
        const totalInc = res.allIncome.reduce((s: number, i: any) => s + Number(i.amount || 0), 0);
        const gross = totalRev - totalCop;
        const net = gross + totalInc - totalExp;

        await downloadExcel(`Global_Summary_${exportFrom}_to_${exportTo}`, [
          {
            sheetName: "Executive Summary",
            headers: ["Metric", "Amount (₦)", "Notes"],
            rows: [
              ["Period From", exportFrom, ""],
              ["Period To", exportTo, ""],
              ["Total Sales Revenue", totalRev, "All ledgers combined"],
              ["Total Cost of Production (COP)", totalCop, "Direct manufacturing cost"],
              ["Gross Profit", gross, "Revenue - COP"],
              ["Total Operating Expenses", totalExp, "Company overhead & running costs"],
              ["Additional Income", totalInc, "Sundry / other revenues"],
              ["Net Income", net, "Gross Profit + Additional Income - Expenses"],
            ],
          },
          {
            sheetName: "Sales Records",
            headers: ["Date", "Ledger", "Client", "Item", "Qty", "Price (₦)", "Balance (₦)", "Payment", "Delivery", "Notes"],
            rows: res.allSales.map((s: any) => [
              s.entry_date || "",
              s.ledger === "publishing_ledger" ? "Fixed Cost Product" : "Non-Fixed Cost Product",
              s.client_name || "",
              s.description || "",
              Number(s.qty || 1),
              Number(s.price || 0),
              Number(s.balance || 0),
              s.payment_method || "",
              s.delivery_method || "",
              s.note || "",
            ]),
          },
          {
            sheetName: "Cost of Production",
            headers: ["Date", "Ledger", "Item", "Amount (₦)", "Notes"],
            rows: res.allCops.map((c: any) => [
              c.entry_date || "",
              c.ledger === "publishing_ledger" ? "Fixed Cost Product" : "Non-Fixed Cost Product",
              c.item || "",
              Number(c.amount || 0),
              c.note || "",
            ]),
          },
          {
            sheetName: "Expenses & Income",
            headers: ["Date", "Type", "Category / Source", "Description", "Amount (₦)"],
            rows: [
              ...res.allExpenses.map((e: any) => [
                e.entry_date || "", "Expense", e.category || "General", e.description || "", Number(e.amount || 0),
              ]),
              ...res.allIncome.map((i: any) => [
                i.entry_date || "", "Income", i.source || "General", i.description || "", Number(i.amount || 0),
              ]),
            ],
          },
        ]);
      }
    } catch {
      alert("Failed to export global summary");
    } finally {
      setExportLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6 lg:p-8">
      {/* ── Page header ─────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Overview
          </h1>
          <p className="mt-1 text-sm text-muted">
            This week&apos;s performance since{" "}
            {new Date(data.startStr).toLocaleDateString("en-NG", {
              weekday: "long",
              day: "numeric",
              month: "short",
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setShowExport(!showExport)}
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink shadow-sm transition hover:bg-surface-subtle"
          >
            <Download className="h-4 w-4 text-muted" />
            Export Report
          </button>
        </div>
      </div>

      {/* Export panel — slide-down */}
      {showExport && (
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm flex flex-col lg:flex-row items-end gap-4">
          <div className="flex-1 flex flex-col sm:flex-row gap-4 w-full">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted">From</label>
              <input
                type="date"
                value={exportFrom}
                onChange={(e) => setExportFrom(e.target.value)}
                className="px-3 py-2 border border-line-control bg-bg text-ink rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-muted">To</label>
              <input
                type="date"
                value={exportTo}
                onChange={(e) => setExportTo(e.target.value)}
                className="px-3 py-2 border border-line-control bg-bg text-ink rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <button
              onClick={() => handleExport("xlsx")}
              disabled={exportLoading}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover disabled:opacity-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              {exportLoading ? "Exporting..." : "Excel (.xlsx)"}
            </button>
            <button
              onClick={() => handleExport("csv")}
              disabled={exportLoading}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-lg border border-line-control bg-surface-subtle px-4 py-2.5 text-sm font-semibold text-ink shadow-sm transition hover:bg-line disabled:opacity-50"
            >
              <FileSpreadsheet className="h-4 w-4 text-primary-text" />
              CSV (.csv)
            </button>
            <button
              onClick={() => handleExport("pdf")}
              disabled={exportLoading}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-lg border border-line-control bg-surface-subtle px-4 py-2.5 text-sm font-semibold text-ink shadow-sm transition hover:bg-line disabled:opacity-50"
            >
              <FileText className="h-4 w-4 text-rose-400" />
              PDF
            </button>
          </div>
        </div>
      )}

      {/* ── KPI row: even 4-across grid ─────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total revenue"
          value={formatCurrency(data.totalRev + data.totalInc)}
          delta={getDelta(data.totalRev + data.totalInc, data.prevRev + data.prevInc)}
        />
        <StatCard
          label="Total expenses"
          value={formatCurrency(data.totalExp + data.totalCop)}
          delta={getDelta(data.totalExp + data.totalCop, data.prevExp + data.prevCop)}
        />
        <StatCard
          label="Gross profit"
          value={formatCurrency(grossProfit)}
          delta={getDelta(grossProfit, prevGross)}
        />
        <StatCard
          label="Net profit"
          value={formatCurrency(netProfit)}
          delta={getDelta(netProfit, prevNet)}
        />
      </div>

      {hasData ? (
        <>
          {/* ── Chart + category breakdown ──────────── */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm xl:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-ink">
                  Revenue vs expenses
                </h2>
                <div className="flex items-center gap-4 text-xs text-muted">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#226B22]" />{" "}
                    Revenue
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />{" "}
                    Expenses
                  </span>
                </div>
              </div>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} barGap={4}>
                    <CartesianGrid vertical={false} stroke="#212821" />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      dy={8}
                      tick={{ fontSize: 12, fill: "#9BA89C" }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      width={64}
                      tick={{ fontSize: 12, fill: "#9BA89C" }}
                      tickFormatter={(v: number) => formatCompactCurrency(v)}
                    />
                    <Tooltip
                      cursor={{ fill: "#181D18" }}
                      formatter={(value: any, name: any) => [
                        formatCurrency(Number(value) || 0),
                        String(name),
                      ]}
                      contentStyle={{
                        backgroundColor: "#111411",
                        borderRadius: 12,
                        border: "1px solid #212821",
                        color: "#F2F5F2",
                        fontSize: 12,
                        boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
                      }}
                    />
                    <Bar
                      dataKey="revenue"
                      name="Revenue"
                      fill="#226B22"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={28}
                    />
                    <Bar
                      dataKey="expenses"
                      name="Expenses"
                      fill="#FBBF24"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={28}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Where the money went */}
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
              <h2 className="text-base font-semibold text-ink">
                Where the money went
              </h2>
              <p className="mt-1 text-xs text-muted">
                Top expense categories this period
              </p>
              {data.expenseCategories.length > 0 ? (
                <ul className="mt-4 space-y-4">
                  {data.expenseCategories.map((c) => (
                    <li key={c.name}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-ink">
                          {c.name}
                        </span>
                        <span className="tabular-nums text-muted">
                          {formatCurrency(c.amount)}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-surface-subtle">
                        <div
                          className="h-1.5 rounded-full bg-primary"
                          style={{
                            width: `${(c.amount / maxCategory) * 100}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-6 text-center text-sm text-muted">
                  No expense data yet
                </p>
              )}
            </div>
          </div>

          {/* ── Recent records ──────────────────────── */}
          {data.recentRecords.length > 0 && (
            <div className="rounded-2xl border border-line bg-surface shadow-sm">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="text-base font-semibold text-ink">
                  Recent records
                </h2>
              </div>
              <ul className="divide-y divide-line px-5">
                {data.recentRecords.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center justify-between py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                          r.type === "income"
                            ? "bg-success-bg text-success"
                            : "bg-surface-subtle text-muted"
                        }`}
                      >
                        {r.type === "income" ? "↑" : "↓"}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-ink">
                          {r.description}
                        </p>
                        <p className="text-xs text-muted">{r.date}</p>
                      </div>
                    </div>
                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        r.type === "income"
                          ? "text-success"
                          : "text-ink"
                      }`}
                    >
                      {r.type === "income" ? "+" : "−"}
                      {formatCurrency(r.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      ) : (
        /* ── Designed empty state ── */
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-control bg-surface px-6 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-tint text-primary-text">
            <Inbox className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-ink">
            No records yet
          </h2>
          <p className="mt-1 max-w-sm text-sm text-muted">
            Add your first income or expense and this dashboard will come to
            life with insights.
          </p>
          <a
            href="/income-expenses"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-hover"
          >
            <Plus className="h-4 w-4" /> Add your first record
          </a>
        </div>
      )}
    </div>
  );
}
