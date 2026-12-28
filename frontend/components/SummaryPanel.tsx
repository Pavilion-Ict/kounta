"use client";

import { useState, useMemo } from "react";
import { exportSummaryPDF } from "@/lib/pdfUtils";
import { downloadCSV, downloadExcel } from "@/lib/exportUtils";
import { FileSpreadsheet, FileText } from "lucide-react";

export default function SummaryPanel({ 
  rows, 
  copRows, 
  stockLogs = [],
  onClose,
  title
}: { 
  rows: any[]; 
  copRows: any[]; 
  stockLogs?: any[];
  onClose: () => void;
  title: string;
}) {
  const TODAY = new Date().toISOString().split('T')[0];
  
  const allDates = [
    ...rows.map(r => r.entry_date || r.created_at.split('T')[0]),
    ...copRows.map(r => r.entry_date || r.created_at.split('T')[0]),
    ...(stockLogs || []).map(r => r.date || r.created_at?.split('T')[0])
  ].filter(Boolean).sort();
  const minDate = allDates[0] || TODAY;
  const maxDate = allDates[allDates.length - 1] || TODAY;
  
  const [from, setFrom] = useState(minDate);
  const [to, setTo] = useState(maxDate);

  const inRange = useMemo(() => {
    return rows.filter(r => {
      const d = r.entry_date || r.created_at.split('T')[0];
      return d >= from && d <= to;
    });
  }, [rows, from, to]);

  const copInRange = useMemo(() => {
    return copRows.filter(r => {
      const d = r.entry_date || r.created_at.split('T')[0];
      return d >= from && d <= to;
    });
  }, [copRows, from, to]);

  const stockInRange = useMemo(() => {
    return (stockLogs || []).filter(s => {
      const d = s.date || s.created_at?.split('T')[0];
      return d >= from && d <= to;
    });
  }, [stockLogs, from, to]);

  const byDate = useMemo(() => {
    const map: Record<string, any[]> = {};
    inRange.forEach(r => { 
      const d = r.entry_date || r.created_at.split('T')[0];
      if (!map[d]) map[d] = []; 
      map[d].push(r); 
    });
    stockInRange.forEach(s => {
      const d = s.date || s.created_at?.split('T')[0];
      if (!map[d]) map[d] = [];
    });
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]));
  }, [inRange, stockInRange]);

  const totalRevenue = inRange.reduce((s, r) => {
    return (title.includes("Publishing") || title.includes("Digital Prints"))
      ? s + Number(r.price) 
      : s + (Number(r.qty) * Number(r.price));
  }, 0);
  const totalCop = copInRange.reduce((s, r) => s + Number(r.amount), 0);
  const grossProfit = totalRevenue - totalCop;

  const handleExportPDF = () => {
    exportSummaryPDF({
      byDate,
      inRange,
      totalRevenue,
      totalCop,
      grossProfit,
      copRows: copInRange,
      stockLogs: stockInRange,
      from,
      to,
      title
    });
  };

  const handleExportCSV = () => {
    if (inRange.length === 0) {
      alert("No records found in this date range.");
      return;
    }
    const headers = [
      "Date",
      "Client Name",
      "Description / Item",
      "Quantity",
      "Price (₦)",
      "Balance Owed (₦)",
      "Payment Method",
      "Delivery Method",
      "Expenses (₦)",
      "Notes",
    ];
    const rows = inRange.map((r) => [
      r.entry_date || (r.created_at ? r.created_at.split("T")[0] : ""),
      r.client_name || "",
      r.description || "",
      Number(r.qty || 1),
      Number(r.price || 0),
      Number(r.balance || 0),
      r.payment_method || "",
      r.delivery_method || "",
      Number(r.expenses || 0),
      r.note || "",
    ]);
    const cleanTitle = title.replace(/\s+/g, "_");
    downloadCSV(`${cleanTitle}_Summary_${from}_to_${to}`, headers, rows);
  };

  const handleExportExcel = async () => {
    if (inRange.length === 0 && copInRange.length === 0 && stockInRange.length === 0) {
      alert("No records found in this date range.");
      return;
    }

    const sheets: { sheetName: string; headers: string[]; rows: (string | number | null | undefined)[][] }[] = [
      {
        sheetName: "Summary",
        headers: ["Metric", "Value"],
        rows: [
          ["Report", `${title} Summary`],
          ["Period From", from],
          ["Period To", to],
          ["Total Entries", inRange.length],
          ["Total Revenue (₦)", totalRevenue],
          ["Total COP (₦)", totalCop],
          ["Gross Profit (₦)", grossProfit],
        ],
      },
      {
        sheetName: "Sales Records",
        headers: [
          "Date",
          "Client Name",
          "Description / Item",
          "Quantity",
          "Price (₦)",
          "Balance Owed (₦)",
          "Payment Method",
          "Delivery Method",
          "Expenses (₦)",
          "Notes",
        ],
        rows: inRange.map((r) => [
          r.entry_date || (r.created_at ? r.created_at.split("T")[0] : ""),
          r.client_name || "",
          r.description || "",
          Number(r.qty || 1),
          Number(r.price || 0),
          Number(r.balance || 0),
          r.payment_method || "",
          r.delivery_method || "",
          Number(r.expenses || 0),
          r.note || "",
        ]),
      },
    ];

    if (copInRange.length > 0) {
      sheets.push({
        sheetName: "Cost of Production",
        headers: ["Date", "Item", "Amount (₦)", "Notes"],
        rows: copInRange.map((c) => [
          c.entry_date || (c.created_at ? c.created_at.split("T")[0] : ""),
          c.item || "",
          Number(c.amount || 0),
          c.note || "",
        ]),
      });
    }

    if (stockInRange.length > 0) {
      sheets.push({
        sheetName: "Stock Logs",
        headers: ["Date", "Opening Stock", "Closing Stock", "Notes"],
        rows: stockInRange.map((s) => [
          s.date || "",
          s.opening_stock || "",
          s.closing_stock || "",
          s.additional_notes || "",
        ]),
      });
    }

    const cleanTitle = title.replace(/\s+/g, "_");
    await downloadExcel(`${cleanTitle}_Summary_${from}_to_${to}`, sheets);
  };

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-surface border border-line rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
        
        {/* Header */}
        <div className="sticky top-0 bg-surface border-b border-line p-6 flex justify-between items-center z-10 rounded-t-2xl">
          <div>
            <h2 className="text-2xl font-bold text-ink">{title} Summary Report</h2>
            <p className="text-sm text-muted mt-1">
              {inRange.length} entr{inRange.length !== 1 ? "ies" : "y"} · {new Date(from).toLocaleDateString()} &rarr; {new Date(to).toLocaleDateString()}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-muted hover:text-ink hover:bg-surface-subtle rounded-full transition-colors">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div className="p-6">
          {/* Controls */}
          <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-end gap-4 bg-bg p-4 rounded-xl border border-line mb-6">
            <div className="w-full sm:w-auto">
              <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">From Date</label>
              <input type="date" value={from} onChange={e => setFrom(e.target.value)} className="block w-full px-3 py-2 border border-line-control bg-surface text-ink rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-sm" />
            </div>
            <div className="w-full sm:w-auto">
              <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">To Date</label>
              <input type="date" value={to} onChange={e => setTo(e.target.value)} className="block w-full px-3 py-2 border border-line-control bg-surface text-ink rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent text-sm" />
            </div>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto sm:ml-auto mt-2 sm:mt-0">
              <button onClick={() => { setFrom(minDate); setTo(maxDate); }} className="flex-1 sm:flex-none px-3 py-2 bg-surface border border-line-control text-ink rounded-lg text-xs font-medium hover:bg-surface-subtle">All time</button>
              <button onClick={() => { setFrom(TODAY); setTo(TODAY); }} className="flex-1 sm:flex-none px-3 py-2 bg-surface border border-line-control text-ink rounded-lg text-xs font-medium hover:bg-surface-subtle">Today</button>
              <button onClick={handleExportExcel} className="flex-1 sm:flex-none px-3.5 py-2 bg-primary text-white rounded-lg text-xs font-bold shadow-sm hover:bg-primary-hover inline-flex items-center justify-center gap-1.5">
                <FileSpreadsheet className="w-3.5 h-3.5" /> Excel (.xlsx)
              </button>
              <button onClick={handleExportCSV} className="flex-1 sm:flex-none px-3.5 py-2 bg-surface-subtle border border-line-control text-ink rounded-lg text-xs font-bold shadow-sm hover:bg-line inline-flex items-center justify-center gap-1.5">
                <FileSpreadsheet className="w-3.5 h-3.5 text-primary-text" /> CSV
              </button>
              <button onClick={handleExportPDF} className="w-full sm:w-auto px-3.5 py-2 bg-surface-subtle border border-line-control text-ink rounded-lg text-xs font-bold shadow-sm hover:bg-line inline-flex items-center justify-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-rose-400" /> PDF
              </button>
            </div>
          </div>

          {/* Totals Banner */}
          <div className="flex flex-col md:flex-row rounded-xl overflow-hidden mb-8 border border-line shadow-sm divide-y md:divide-y-0 md:divide-x divide-line">
            <div className="flex-1 p-4 bg-bg">
              <div className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Revenue</div>
              <div className="text-2xl font-bold text-primary-text">₦{totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
            </div>
            <div className="flex-1 p-4 bg-bg">
              <div className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Total COP</div>
              <div className="text-2xl font-bold text-brand-yellow">₦{totalCop.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
            </div>
            <div className="flex-1 p-4 bg-surface-subtle border-l border-line">
              <div className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Gross Profit</div>
              <div className={`text-2xl font-bold ${grossProfit >= 0 ? "text-success" : "text-danger"}`}>₦{grossProfit.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
            </div>
          </div>

          {/* By Date Blocks */}
          {byDate.length === 0 && (
            <div className="text-center py-12 text-muted font-medium">No sales or stock records found in this date range.</div>
          )}

          {byDate.map(([date, dRows]) => {
            const isNoMultiply = title.includes("Publishing") || title.includes("Digital Prints");
            const rev = dRows.reduce((s, r) => {
              return isNoMultiply
                ? s + Number(r.price) 
                : s + (Number(r.qty) * Number(r.price));
            }, 0);
            const dayStock = stockInRange.find(s => (s.date || s.created_at?.split('T')[0]) === date);

            return (
              <div key={date} className="mb-6 rounded-xl border border-line overflow-hidden shadow-sm">
                <div className="bg-surface-subtle px-4 py-3 border-b border-line flex justify-between items-center">
                  <h3 className="font-bold text-ink">{new Date(date).toLocaleDateString()}</h3>
                  <span className="text-sm font-medium text-muted">{dRows.length} entries &middot; <span className="font-bold text-ink">₦{rev.toLocaleString('en-US', {minimumFractionDigits: 2})}</span></span>
                </div>
                {dRows.length > 0 && (
                  <div className="overflow-x-auto bg-surface">
                    <table className="min-w-full divide-y divide-line">
                      <thead className="bg-bg">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-bold text-muted uppercase">Client</th>
                          <th className="px-4 py-3 text-left text-xs font-bold text-muted uppercase">Description</th>
                          <th className="px-4 py-3 text-right text-xs font-bold text-muted uppercase">Qty</th>
                          <th className="px-4 py-3 text-right text-xs font-bold text-muted uppercase">Total (₦)</th>
                          <th className="px-4 py-3 text-center text-xs font-bold text-muted uppercase">Payment</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {dRows.map((r) => (
                          <tr key={r.id} className="hover:bg-surface-subtle/60">
                            <td className="px-4 py-2.5 text-sm font-medium text-ink">{r.client_name}</td>
                            <td className="px-4 py-2.5 text-sm text-muted">{r.description}</td>
                            <td className="px-4 py-2.5 text-sm text-right text-ink">{r.qty}</td>
                            <td className="px-4 py-2.5 text-sm text-right font-bold text-ink">{(isNoMultiply ? Number(r.price) : Number(r.qty) * Number(r.price)).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                            <td className="px-4 py-2.5 text-sm text-center capitalize text-muted">{r.payment_method}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {dayStock && (
                  <div className="bg-brand-yellow-bg/50 border-t border-brand-yellow/30 p-4">
                    <div className="text-xs font-bold text-brand-yellow-text uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <span>📦</span> Daily Stock Log ({new Date(date).toLocaleDateString()})
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <div className="bg-surface p-2.5 rounded border border-line shadow-sm">
                        <span className="text-muted font-bold block text-[10px] uppercase mb-1">Opening Stock</span>
                        <p className="text-ink whitespace-pre-wrap">{dayStock.opening_stock || "—"}</p>
                      </div>
                      <div className="bg-surface p-2.5 rounded border border-line shadow-sm">
                        <span className="text-muted font-bold block text-[10px] uppercase mb-1">Additional Notes</span>
                        <p className="text-ink whitespace-pre-wrap">{dayStock.additional_notes || "—"}</p>
                      </div>
                      <div className="bg-surface p-2.5 rounded border border-line shadow-sm">
                        <span className="text-muted font-bold block text-[10px] uppercase mb-1">Closing Stock</span>
                        <p className="text-ink whitespace-pre-wrap">{dayStock.closing_stock || "—"}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* COP Table */}
          {copInRange.length > 0 && (
            <div className="mb-6 rounded-xl border border-brand-yellow/50 overflow-hidden shadow-sm mt-10">
              <div className="bg-brand-yellow-bg px-4 py-3 border-b border-brand-yellow/40 flex justify-between items-center">
                <h3 className="font-bold text-brand-yellow-text">Production Cost (COP) Breakdown</h3>
              </div>
              <div className="overflow-x-auto bg-surface">
                <table className="min-w-full divide-y divide-line">
                  <thead className="bg-bg">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-bold text-muted uppercase">Date</th>
                      <th className="px-4 py-3 text-left text-xs font-bold text-muted uppercase">Cost Item</th>
                      <th className="px-4 py-3 text-left text-xs font-bold text-muted uppercase">Note</th>
                      <th className="px-4 py-3 text-right text-xs font-bold text-muted uppercase">Amount (₦)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {copInRange.map((r) => (
                      <tr key={r.id} className="hover:bg-surface-subtle/60">
                        <td className="px-4 py-2.5 text-sm text-muted">{new Date(r.entry_date || r.created_at).toLocaleDateString()}</td>
                        <td className="px-4 py-2.5 text-sm font-medium text-ink">{r.item}</td>
                        <td className="px-4 py-2.5 text-sm text-muted">{r.note}</td>
                        <td className="px-4 py-2.5 text-sm text-right font-bold text-brand-yellow">{Number(r.amount).toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-bg border-t-2 border-line">
                      <td colSpan={3} className="px-4 py-3 text-right text-xs font-bold text-muted uppercase">Total COP</td>
                      <td className="px-4 py-3 text-right font-bold text-brand-yellow text-lg">₦{totalCop.toLocaleString('en-US', {minimumFractionDigits: 2})}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
