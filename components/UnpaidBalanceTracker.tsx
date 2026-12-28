"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type {
  UnpaidBalanceData,
  UnpaidEntry,
  ClientDebtSummary,
} from "@/types/api";
import { apiFetch } from "@/lib/apiClient";
import {
  CreditCard,
  Users,
  AlertCircle,
  Clock,
  Search,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  DollarSign,
  X,
  Receipt,
  Download,
  FileSpreadsheet,
  Calendar,
} from "lucide-react";
import { exportUnpaidBalances } from "@/lib/exportUtils";

interface UnpaidBalanceTrackerProps {
  initialData: UnpaidBalanceData;
}

export default function UnpaidBalanceTracker({ initialData }: UnpaidBalanceTrackerProps) {
  const router = useRouter();
  const [data, setData] = useState<UnpaidBalanceData>(initialData);
  const [viewMode, setViewMode] = useState<"client" | "itemized">("client");
  const [searchQuery, setSearchQuery] = useState("");
  const [ledgerFilter, setLedgerFilter] = useState<string>("ALL");
  const [expandedClients, setExpandedClients] = useState<Record<string, boolean>>({});

  // Export Date Range Modal/Panel State
  const [showExportPanel, setShowExportPanel] = useState(false);
  const [exportFrom, setExportFrom] = useState("");
  const [exportTo, setExportTo] = useState(new Date().toISOString().split("T")[0]);

  // Payment Modal State
  const [selectedEntry, setSelectedEntry] = useState<UnpaidEntry | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>("");
  const [paymentNote, setPaymentNote] = useState<string>("");
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [paymentSuccessMsg, setPaymentSuccessMsg] = useState<string | null>(null);

  const toggleClient = (clientName: string) => {
    setExpandedClients((prev) => ({
      ...prev,
      [clientName]: !prev[clientName],
    }));
  };

  const handleOpenPaymentModal = (entry: UnpaidEntry) => {
    setSelectedEntry(entry);
    setPaymentAmount(entry.balance.toString());
    setPaymentNote("");
    setPaymentSuccessMsg(null);
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEntry) return;

    const amount = Number(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      alert("Please enter a valid payment amount greater than zero.");
      return;
    }

    if (amount > selectedEntry.balance) {
      alert("Payment amount cannot exceed the outstanding balance of ₦" + selectedEntry.balance.toLocaleString());
      return;
    }

    setIsSubmittingPayment(true);
    try {
      await apiFetch("/unpaid-balances/payments", {
        method: "POST",
        body: JSON.stringify({
          ledger: selectedEntry.ledger,
          id: selectedEntry.id,
          amountPaid: amount,
          note: paymentNote,
        }),
      });
      router.refresh();

      const updatedEntries = data.entries
        .map((e) => {
          if (e.id === selectedEntry.id && e.ledger === selectedEntry.ledger) {
            const newBal = e.balance - amount;
            return { ...e, balance: newBal };
          }
          return e;
        })
        .filter((e) => e.balance > 0);

      const clientMap: Record<string, UnpaidEntry[]> = {};
      let newTotal = 0;
      let u30 = 0, d3060 = 0, o60 = 0;

      updatedEntries.forEach((e) => {
        newTotal += e.balance;
        if (e.daysOld <= 30) u30 += e.balance;
        else if (e.daysOld <= 60) d3060 += e.balance;
        else o60 += e.balance;

        const c = e.client_name?.trim() || "Unknown Client";
        if (!clientMap[c]) clientMap[c] = [];
        clientMap[c].push(e);
      });

      const updatedGroups: ClientDebtSummary[] = Object.entries(clientMap)
        .map(([client_name, entries]) => ({
          client_name,
          total_balance: entries.reduce((s, e) => s + e.balance, 0),
          total_orders: entries.length,
          oldest_entry_date: entries[0]?.entry_date || null,
          entries,
        }))
        .sort((a, b) => b.total_balance - a.total_balance);

      setData({
        entries: updatedEntries,
        clientGroups: updatedGroups,
        totalOutstanding: newTotal,
        totalDebtors: updatedGroups.length,
        aging: {
          under30Days: u30,
          days30to60: d3060,
          over60Days: o60,
        },
      });

      setPaymentSuccessMsg(
        `Payment of ₦${amount.toLocaleString()} successfully recorded for ${selectedEntry.client_name}!`
      );
      setTimeout(() => {
        setSelectedEntry(null);
        setPaymentSuccessMsg(null);
      }, 1400);
    } catch (err: any) {
      alert(err.message || "Failed to record payment");
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  // Filtered entries and clients
  const filteredEntries = data.entries.filter((entry) => {
    const matchesSearch =
      !searchQuery.trim() ||
      entry.client_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.description?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesLedger =
      ledgerFilter === "ALL" || entry.ledger === ledgerFilter;

    return matchesSearch && matchesLedger;
  });

  const filteredClientGroups = data.clientGroups.filter((group) => {
    const matchesSearch =
      !searchQuery.trim() ||
      group.client_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      group.entries.some((e) =>
        e.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );

    const matchesLedger =
      ledgerFilter === "ALL" ||
      group.entries.some((e) => e.ledger === ledgerFilter);

    return matchesSearch && matchesLedger;
  });

  const handleDateRangeExport = (format: "xlsx" | "csv") => {
    const toExport = filteredEntries.filter((e) => {
      const entryDate = e.entry_date || e.created_at.split("T")[0];
      if (exportFrom && entryDate < exportFrom) return false;
      if (exportTo && entryDate > exportTo) return false;
      return true;
    });

    if (toExport.length === 0) {
      alert("No unpaid balance records found in the selected date range.");
      return;
    }

    exportUnpaidBalances(format, toExport);
    setShowExportPanel(false);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 sm:p-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink flex items-center gap-2.5">
            <Receipt className="w-7 h-7 text-primary-text" />
            Unpaid Balance Tracker
          </h1>
          <p className="text-sm text-muted mt-1">
            Track customer debts, aging receivables, and settle outstanding balances across all sales ledgers.
          </p>
        </div>

        {/* Export Trigger Button */}
        <button
          onClick={() => setShowExportPanel(!showExportPanel)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-surface border border-line text-ink hover:bg-surface-subtle rounded-xl text-xs font-semibold shadow-xs transition self-start sm:self-auto"
        >
          <Download className="w-4 h-4 text-muted" />
          Export Data
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showExportPanel ? "rotate-180" : ""}`} />
        </button>
      </div>

      {/* Collapsible Date Range Export Panel */}
      {showExportPanel && (
        <div className="bg-surface p-5 rounded-2xl border border-line shadow-sm flex flex-col sm:flex-row items-end gap-4">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div>
              <label className="block text-xs font-semibold text-muted uppercase mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> From Date (Optional)
              </label>
              <input
                type="date"
                value={exportFrom}
                onChange={(e) => setExportFrom(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-bg border border-line-control rounded-xl text-ink focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted uppercase mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> To Date
              </label>
              <input
                type="date"
                value={exportTo}
                onChange={(e) => setExportTo(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-bg border border-line-control rounded-xl text-ink focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => handleDateRangeExport("xlsx")}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-semibold shadow-xs transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Excel (.xlsx)
            </button>
            <button
              onClick={() => handleDateRangeExport("csv")}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-surface-subtle hover:bg-line border border-line-control text-ink rounded-xl text-xs font-semibold shadow-xs transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-primary-text" />
              CSV (.csv)
            </button>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Outstanding */}
        <div className="bg-surface p-5 rounded-2xl shadow-xs border border-line">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Outstanding</span>
            <div className="w-8 h-8 rounded-lg bg-danger-bg text-danger flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-danger">
            ₦{data.totalOutstanding.toLocaleString()}
          </div>
          <p className="text-xs text-muted mt-1">Across {data.entries.length} open sales orders</p>
        </div>

        {/* Total Debtors */}
        <div className="bg-surface p-5 rounded-2xl shadow-xs border border-line">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Debtors Count</span>
            <div className="w-8 h-8 rounded-lg bg-primary-tint text-primary-text flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-ink">
            {data.totalDebtors} Clients
          </div>
          <p className="text-xs text-muted mt-1">Customers with pending balance</p>
        </div>

        {/* Current (< 30 days) */}
        <div className="bg-surface p-5 rounded-2xl shadow-xs border border-line">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Current (&lt; 30 Days)</span>
            <div className="w-8 h-8 rounded-lg bg-brand-yellow-bg text-brand-yellow-text flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-brand-yellow-text">
            ₦{data.aging.under30Days.toLocaleString()}
          </div>
          <p className="text-xs text-muted mt-1">Recent orders with balance</p>
        </div>

        {/* Overdue (> 30 days) */}
        <div className="bg-surface p-5 rounded-2xl shadow-xs border border-line">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Overdue (&gt; 30 Days)</span>
            <div className="w-8 h-8 rounded-lg bg-danger-bg text-danger flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-danger">
            ₦{(data.aging.days30to60 + data.aging.over60Days).toLocaleString()}
          </div>
          <p className="text-xs text-muted mt-1">₦{data.aging.over60Days.toLocaleString()} over 60 days</p>
        </div>
      </div>

      {/* Filter and View Mode Toolbar */}
      <div className="bg-surface p-4 rounded-2xl shadow-xs border border-line flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by client name or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-bg border border-line-control rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Filters & View Switcher */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 bg-bg p-1 rounded-xl border border-line">
            <button
              onClick={() => setLedgerFilter("ALL")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                ledgerFilter === "ALL"
                  ? "bg-surface-subtle text-ink shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              All Ledgers
            </button>
            <button
              onClick={() => setLedgerFilter("publishing_ledger")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                ledgerFilter === "publishing_ledger"
                  ? "bg-primary-tint text-primary-text shadow-xs font-semibold"
                  : "text-muted hover:text-ink"
              }`}
            >
              Fixed Cost
            </button>
            <button
              onClick={() => setLedgerFilter("digital_prints_ledger")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                ledgerFilter === "digital_prints_ledger"
                  ? "bg-primary-tint text-primary-text shadow-xs font-semibold"
                  : "text-muted hover:text-ink"
              }`}
            >
              Non-Fixed Cost
            </button>
          </div>

          <div className="flex items-center gap-1 bg-bg p-1 rounded-xl border border-line">
            <button
              onClick={() => setViewMode("client")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                viewMode === "client"
                  ? "bg-primary text-white shadow-xs font-semibold"
                  : "text-muted hover:text-ink"
              }`}
            >
              By Client
            </button>
            <button
              onClick={() => setViewMode("itemized")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                viewMode === "itemized"
                  ? "bg-primary text-white shadow-xs font-semibold"
                  : "text-muted hover:text-ink"
              }`}
            >
              Itemized Orders
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {viewMode === "client" ? (
        /* Client Grouped Accordion */
        <div className="space-y-3">
          {filteredClientGroups.length === 0 ? (
            <div className="bg-surface rounded-2xl p-12 text-center text-muted border border-line">
              <CheckCircle2 className="w-10 h-10 text-success mx-auto mb-3" />
              <h3 className="text-base font-semibold text-ink">No Outstanding Debtors</h3>
              <p className="text-xs text-muted mt-1">All clients are fully paid up for this criteria!</p>
            </div>
          ) : (
            filteredClientGroups.map((group) => {
              const isExpanded = !!expandedClients[group.client_name];

              return (
                <div
                  key={group.client_name}
                  className="bg-surface rounded-2xl border border-line shadow-xs overflow-hidden transition"
                >
                  {/* Client Summary Header */}
                  <div
                    onClick={() => toggleClient(group.client_name)}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-surface-subtle/60 select-none"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary-tint text-primary-text flex items-center justify-center font-bold text-sm">
                        {group.client_name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-semibold text-ink text-base">
                          {group.client_name}
                        </h3>
                        <p className="text-xs text-muted">
                          {group.total_orders} unpaid order{group.total_orders > 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 self-end sm:self-auto">
                      <div className="text-right">
                        <div className="text-xs text-muted font-medium uppercase tracking-wider">Balance Owed</div>
                        <div className="text-lg font-bold text-danger">
                          ₦{group.total_balance.toLocaleString()}
                        </div>
                      </div>
                      <div className="p-1.5 rounded-lg bg-surface-subtle text-muted">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Itemized Orders for this Client */}
                  {isExpanded && (
                    <div className="border-t border-line bg-bg p-4 sm:p-6 space-y-3">
                      <h4 className="text-xs font-semibold text-muted uppercase tracking-wider">
                        Unpaid Orders for {group.client_name}
                      </h4>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="text-muted uppercase tracking-wider font-semibold border-b border-line pb-2">
                            <tr>
                              <th className="py-2 px-3">Date</th>
                              <th className="py-2 px-3">Ledger</th>
                              <th className="py-2 px-3">Description</th>
                              <th className="py-2 px-3 text-right">Price</th>
                              <th className="py-2 px-3 text-right">Balance Owed</th>
                              <th className="py-2 px-3 text-right">Age</th>
                              <th className="py-2 px-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line">
                            {group.entries.map((entry) => (
                              <tr key={entry.id} className="hover:bg-surface-subtle/50">
                                <td className="py-2.5 px-3 text-muted whitespace-nowrap">
                                  {entry.entry_date || new Date(entry.created_at).toLocaleDateString("en-GB")}
                                </td>
                                <td className="py-2.5 px-3 whitespace-nowrap">
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-surface-subtle text-ink">
                                    {entry.ledgerTitle}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-ink font-medium">
                                  {entry.description} (x{entry.qty})
                                </td>
                                <td className="py-2.5 px-3 text-right text-muted">
                                  ₦{entry.price.toLocaleString()}
                                </td>
                                <td className="py-2.5 px-3 text-right font-bold text-danger">
                                  ₦{entry.balance.toLocaleString()}
                                </td>
                                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                                      entry.daysOld > 60
                                        ? "bg-danger-bg text-danger"
                                        : entry.daysOld > 30
                                        ? "bg-brand-yellow-bg text-brand-yellow-text"
                                        : "bg-success-bg text-success"
                                    }`}
                                  >
                                    {entry.daysOld}d ago
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <button
                                    onClick={() => handleOpenPaymentModal(entry)}
                                    className="px-3 py-1 bg-primary hover:bg-primary-hover text-white text-[11px] font-semibold rounded-lg transition shadow-xs"
                                  >
                                    Record Payment
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* Itemized Orders Table */
        <div className="bg-surface rounded-2xl border border-line shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-subtle text-muted uppercase tracking-wider font-semibold border-b border-line">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Ledger</th>
                  <th className="px-4 py-3">Item / Service</th>
                  <th className="px-4 py-3 text-right">Total Price</th>
                  <th className="px-4 py-3 text-right">Balance Due</th>
                  <th className="px-4 py-3 text-right">Aging</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredEntries.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-muted">
                      No unpaid orders found matching your filters.
                    </td>
                  </tr>
                ) : (
                  filteredEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-surface-subtle/60 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap text-muted">
                        {entry.entry_date || new Date(entry.created_at).toLocaleDateString("en-GB")}
                      </td>
                      <td className="px-4 py-3 font-semibold text-ink whitespace-nowrap">
                        {entry.client_name}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-surface-subtle text-ink">
                          {entry.ledgerTitle}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-ink font-medium">
                        {entry.description} (x{entry.qty})
                      </td>
                      <td className="px-4 py-3 text-right text-muted">
                        ₦{entry.price.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-danger text-sm">
                        ₦{entry.balance.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                            entry.daysOld > 60
                              ? "bg-danger-bg text-danger"
                              : entry.daysOld > 30
                              ? "bg-brand-yellow-bg text-brand-yellow-text"
                              : "bg-success-bg text-success"
                          }`}
                        >
                          {entry.daysOld} days
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => handleOpenPaymentModal(entry)}
                          className="px-3 py-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg transition shadow-xs"
                        >
                          Record Payment
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payment Settlement Modal */}
      {selectedEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-surface rounded-2xl shadow-2xl max-w-md w-full border border-line overflow-hidden">
            <div className="px-6 py-4 border-b border-line flex items-center justify-between bg-bg">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-success-bg text-success flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <h3 className="font-semibold text-ink">Record Balance Payment</h3>
              </div>
              <button
                onClick={() => setSelectedEntry(null)}
                className="p-1 rounded-lg hover:bg-surface-subtle text-muted"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitPayment} className="p-6 space-y-4">
              {paymentSuccessMsg ? (
                <div className="p-4 rounded-xl bg-success-bg text-success border border-success/30 text-sm flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
                  {paymentSuccessMsg}
                </div>
              ) : (
                <>
                  <div className="bg-bg p-3.5 rounded-xl border border-line text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-muted">Client:</span>
                      <span className="font-bold text-ink">{selectedEntry.client_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">Item:</span>
                      <span className="text-ink">{selectedEntry.description}</span>
                    </div>
                    <div className="flex justify-between border-t border-line pt-1.5">
                      <span className="text-muted">Total Price:</span>
                      <span className="text-ink">₦{selectedEntry.price.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between font-semibold">
                      <span className="text-danger">Current Balance:</span>
                      <span className="text-danger font-bold">
                        ₦{selectedEntry.balance.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Payment Amount (₦)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="1"
                        max={selectedEntry.balance}
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                        required
                        className="flex-1 px-3 py-2 text-sm bg-bg border border-line-control rounded-xl text-ink focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                      <button
                        type="button"
                        onClick={() => setPaymentAmount(selectedEntry.balance.toString())}
                        className="px-3 py-2 bg-surface-subtle hover:bg-line text-ink text-xs font-medium rounded-xl transition"
                      >
                        Full Settle
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Payment Note / Reference (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Bank transfer ref #1234, cash received"
                      value={paymentNote}
                      onChange={(e) => setPaymentNote(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-bg border border-line-control rounded-xl text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedEntry(null)}
                      className="px-4 py-2 text-xs font-medium text-muted hover:bg-surface-subtle rounded-xl transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingPayment}
                      className="px-5 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl transition shadow-xs disabled:opacity-50"
                    >
                      {isSubmittingPayment ? "Recording..." : "Confirm Payment"}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
