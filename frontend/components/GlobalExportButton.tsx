"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/apiClient";
import { exportGlobalSummaryPDF } from "@/lib/pdfUtils";
import { downloadCSV, downloadExcel } from "@/lib/exportUtils";
import { FileSpreadsheet, FileText, ChevronDown, Download } from "lucide-react";

export default function GlobalExportButton() {
  const TODAY = new Date().toISOString().split('T')[0];
  const [from, setFrom] = useState(TODAY);
  const [to, setTo] = useState(TODAY);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const LEDGERS = [
    { key: "publishing_ledger", title: "Fixed Cost Product" },
    { key: "digital_prints_ledger", title: "Non-Fixed Cost Product" },
    { key: "general_ledger", title: "General" },
  ];

  const handleExport = async (format: "pdf" | "xlsx" | "csv") => {
    setShowDropdown(false);
    setLoading(true);
    try {
      const params = new URLSearchParams({ from, to });
      const data = await apiFetch<{
        allSales: any[];
        allCops: any[];
        allExpenses: any[];
        allIncome: any[];
        allStockLogs: any[];
      }>(`/dashboard/summary?${params.toString()}`);

      const ledgersData = LEDGERS.map(({ key, title }) => {
        const inRange = data.allSales.filter((r: any) => r.ledger === key);
        const copInRange = data.allCops.filter((r: any) => r.ledger === key);
        const stockLogsInRange =
          key === "publishing_ledger"
            ? (data.allStockLogs || []).filter((s: any) => {
                const d = s.date || s.created_at?.split("T")[0];
                return d >= from && d <= to;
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
          if (key === "publishing_ledger" || key === "digital_prints_ledger") {
            totalRevenue += Number(r.price || 0);
          } else {
            totalRevenue += Number(r.qty || 1) * Number(r.price || 0);
          }
        });

        const totalCop = copInRange.reduce(
          (s: number, r: any) => s + Number(r.amount),
          0
        );
        const grossProfit = totalRevenue - totalCop;

        return {
          key,
          title,
          byDate,
          inRange,
          totalRevenue,
          totalCop,
          netProfit: grossProfit,
          copRows: copInRange,
          stockLogs: stockLogsInRange,
        };
      }).filter(
        (l) => l.inRange.length > 0 || l.copRows.length > 0 || l.stockLogs.length > 0
      );

      if (
        ledgersData.length === 0 &&
        data.allExpenses.length === 0 &&
        data.allIncome.length === 0
      ) {
        alert("No records found in this date range.");
        return;
      }

      if (format === "pdf") {
        exportGlobalSummaryPDF({
          ledgers: ledgersData,
          allExpenses: data.allExpenses,
          allIncome: data.allIncome,
          from,
          to,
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
        const rows = data.allSales.map((s: any) => [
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
        downloadCSV(`Global_Sales_Summary_${from}_to_${to}`, headers, rows);
        return;
      }

      if (format === "xlsx") {
        let totalRev = 0, totalCop = 0;
        ledgersData.forEach(l => {
          totalRev += l.totalRevenue;
          totalCop += l.totalCop;
        });
        const totalExp = data.allExpenses.reduce((s: number, e: any) => s + Number(e.amount || 0), 0);
        const totalInc = data.allIncome.reduce((s: number, i: any) => s + Number(i.amount || 0), 0);
        const gross = totalRev - totalCop;
        const net = gross + totalInc - totalExp;

        const summaryHeaders = ["Metric", "Amount (₦)", "Notes"];
        const summaryRows = [
          ["Period From", from, ""],
          ["Period To", to, ""],
          ["Total Sales Revenue", totalRev, "All ledgers combined"],
          ["Total Cost of Production (COP)", totalCop, "Direct manufacturing cost"],
          ["Gross Profit", gross, "Revenue - COP"],
          ["Total Operating Expenses", totalExp, "Company overhead & running costs"],
          ["Additional Income", totalInc, "Sundry / other revenues"],
          ["Net Income", net, "Gross Profit + Additional Income - Expenses"],
        ];

        const salesHeaders = [
          "Date", "Ledger", "Client", "Item", "Qty", "Price (₦)", "Balance (₦)", "Payment", "Delivery", "Notes"
        ];
        const salesRows = data.allSales.map((s: any) => [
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
        ]);

        const copHeaders = ["Date", "Ledger", "Item", "Amount (₦)", "Notes"];
        const copRows = data.allCops.map((c: any) => [
          c.entry_date || "",
          c.ledger === "publishing_ledger" ? "Fixed Cost Product" : "Non-Fixed Cost Product",
          c.item || "",
          Number(c.amount || 0),
          c.note || "",
        ]);

        const financeHeaders = ["Date", "Type", "Category / Source", "Description", "Amount (₦)"];
        const expRows = data.allExpenses.map((e: any) => [
          e.entry_date || "", "Expense", e.category || "General", e.description || "", Number(e.amount || 0)
        ]);
        const incRows = data.allIncome.map((i: any) => [
          i.entry_date || "", "Income", i.source || "General", i.description || "", Number(i.amount || 0)
        ]);

        downloadExcel(`Global_Summary_${from}_to_${to}`, [
          { sheetName: "Executive Summary", headers: summaryHeaders, rows: summaryRows },
          { sheetName: "Sales Records", headers: salesHeaders, rows: salesRows },
          { sheetName: "Cost of Production", headers: copHeaders, rows: copRows },
          { sheetName: "Expenses & Income", headers: financeHeaders, rows: [...expRows, ...incRows] },
        ]);
      }
    } catch (e) {
      console.error(e);
      alert("Failed to export data.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-surface p-6 rounded-2xl shadow-xs border border-line mb-10 flex flex-col sm:flex-row items-center gap-4">
      <div className="flex-1 flex flex-col sm:flex-row gap-4 items-center w-full">
        <h3 className="font-bold text-ink text-sm uppercase tracking-wider min-w-[max-content] flex items-center gap-1.5">
          <Download className="w-4 h-4 text-primary-text" />
          Global Export
        </h3>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label className="text-xs font-semibold text-muted uppercase">From:</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="w-full sm:w-auto px-3 py-1.5 border border-line-control bg-bg text-ink rounded-lg focus:ring-2 focus:ring-primary text-sm"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label className="text-xs font-semibold text-muted uppercase">To:</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-full sm:w-auto px-3 py-1.5 border border-line-control bg-bg text-ink rounded-lg focus:ring-2 focus:ring-primary text-sm"
          />
        </div>
      </div>

      {/* Export Action Button with Dropdown */}
      <div className="relative w-full sm:w-auto">
        <div className="flex rounded-xl shadow-md overflow-hidden">
          <button
            onClick={() => handleExport("xlsx")}
            disabled={loading}
            className="flex-1 sm:flex-initial px-5 py-2.5 bg-primary text-white text-sm font-bold hover:bg-primary-hover transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {loading ? "Exporting..." : "Export Excel (.xlsx)"}
          </button>
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            disabled={loading}
            className="px-2.5 bg-primary-hover text-white hover:opacity-90 transition border-l border-white/20 flex items-center justify-center"
            title="More export options"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>

        {/* Dropdown menu */}
        {showDropdown && (
          <div className="absolute right-0 mt-2 w-52 bg-surface rounded-xl shadow-xl border border-line z-30 py-1.5 text-xs">
            <button
              onClick={() => handleExport("xlsx")}
              className="w-full px-4 py-2 text-left hover:bg-surface-subtle flex items-center gap-2 text-ink"
            >
              <FileSpreadsheet className="w-4 h-4 text-success" />
              <span>Microsoft Excel (.xlsx)</span>
            </button>
            <button
              onClick={() => handleExport("csv")}
              className="w-full px-4 py-2 text-left hover:bg-surface-subtle flex items-center gap-2 text-ink"
            >
              <FileSpreadsheet className="w-4 h-4 text-primary-text" />
              <span>Comma Separated (.csv)</span>
            </button>
            <button
              onClick={() => handleExport("pdf")}
              className="w-full px-4 py-2 text-left hover:bg-surface-subtle flex items-center gap-2 text-ink"
            >
              <FileText className="w-4 h-4 text-danger" />
              <span>Printable PDF Document</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
