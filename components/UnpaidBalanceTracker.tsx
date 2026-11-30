"use client";

import { useState } from "react";
import {
  UnpaidBalanceData,
  UnpaidEntry,
  ClientDebtSummary,
  recordDebtPayment,
} from "@/app/actions/unpaid-balances";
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
      await recordDebtPayment({
        ledger: selectedEntry.ledger,
        id: selectedEntry.id,
        amountPaid: amount,
        note: paymentNote,
      });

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
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2.5">
            <Receipt className="w-7 h-7 text-primary" />
            Unpaid Balance Tracker
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Track customer debts, aging receivables, and settle outstanding balances across all sales ledgers.
          </p>
        </div>

        {/* Export Trigger Button */}
        <button
          onClick={() => setShowExportPanel(!showExportPanel)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-xl text-xs font-semibold shadow-xs transition self-start sm:self-auto"
        >
          <Download className="w-4 h-4 text-gray-500" />
          Export Data
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showExportPanel ? "rotate-180" : ""}`} />
        </button>
      </div>

      {/* Collapsible Date Range Export Panel */}
      {showExportPanel && (
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col sm:flex-row items-end gap-4">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> From Date (Optional)
              </label>
              <input
                type="date"
                value={exportFrom}
                onChange={(e) => setExportFrom(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> To Date
              </label>
              <input
                type="date"
                value={exportTo}
                onChange={(e) => setExportTo(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => handleDateRangeExport("xlsx")}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-[#ffffff] rounded-xl text-xs font-semibold shadow-xs transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Excel (.xlsx)
            </button>
            <button
              onClick={() => handleDateRangeExport("csv")}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-primary hover:bg-primary-hover text-[#ffffff] rounded-xl text-xs font-semibold shadow-xs transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              CSV (.csv)
            </button>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Outstanding */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-gray-100">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Outstanding</span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">
            ₦{data.totalOutstanding.toLocaleString()}
          </div>
          <p className="text-xs text-gray-400 mt-1">Across {data.entries.length} open sales orders</p>
        </div>

        {/* Total Debtors */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-gray-100">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Debtors Count</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-primary flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {data.totalDebtors} Clients
          </div>
          <p className="text-xs text-gray-400 mt-1">Customers with pending balance</p>
        </div>

        {/* Current (< 30 days) */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-gray-100">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Current (&lt; 30 Days)</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
            ₦{data.aging.under30Days.toLocaleString()}
          </div>
          <p className="text-xs text-gray-400 mt-1">Recent orders with balance</p>
        </div>

        {/* Overdue (> 30 days) */}
        <div className="bg-white p-5 rounded-2xl shadow-xs border border-gray-100">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Overdue (&gt; 30 Days)</span>
            <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-400 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-red-700 dark:text-red-400">
            ₦{(data.aging.days30to60 + data.aging.over60Days).toLocaleString()}
          </div>
          <p className="text-xs text-gray-400 mt-1">₦{data.aging.over60Days.toLocaleString()} over 60 days</p>
        </div>
      </div>

      {/* Filter and View Mode Toolbar */}
      <div className="bg-white p-4 rounded-2xl shadow-xs border border-gray-100 flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by client name or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Filters & View Switcher */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 bg-gray-50 p-1 rounded-xl border border-gray-200">
            <button
              onClick={() => setLedgerFilter("ALL")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                ledgerFilter === "ALL"
                  ? "bg-white text-gray-900 shadow-xs"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              All Ledgers
            </button>
            <button
              onClick={() => setLedgerFilter("publishing_ledger")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                ledgerFilter === "publishing_ledger"
                  ? "bg-white text-primary shadow-xs font-semibold"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              Fixed Cost
            </button>
            <button
              onClick={() => setLedgerFilter("digital_prints_ledger")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                ledgerFilter === "digital_prints_ledger"
                  ? "bg-white text-primary shadow-xs font-semibold"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              Non-Fixed Cost
            </button>
          </div>

          <div className="flex items-center gap-1 bg-gray-50 p-1 rounded-xl border border-gray-200">
            <button
              onClick={() => setViewMode("client")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                viewMode === "client"
                  ? "bg-primary text-[#ffffff] shadow-xs font-semibold"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              By Client
            </button>
            <button
              onClick={() => setViewMode("itemized")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                viewMode === "itemized"
                  ? "bg-primary text-[#ffffff] shadow-xs font-semibold"
                  : "text-gray-500 hover:text-gray-900"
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
            <div className="bg-white rounded-2xl p-12 text-center text-gray-400 border border-gray-100">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-gray-900">No Outstanding Debtors</h3>
              <p className="text-xs text-gray-500 mt-1">All clients are fully paid up for this criteria!</p>
            </div>
          ) : (
            filteredClientGroups.map((group) => {
              const isExpanded = !!expandedClients[group.client_name];

              return (
                <div
                  key={group.client_name}
                  className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden transition"
                >
                  {/* Client Summary Header */}
                  <div
                    onClick={() => toggleClient(group.client_name)}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-gray-50/50 select-none"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-primary flex items-center justify-center font-bold text-sm">
                        {group.client_name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 text-base">
                          {group.client_name}
                        </h3>
                        <p className="text-xs text-gray-500">
                          {group.total_orders} unpaid order{group.total_orders > 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 self-end sm:self-auto">
                      <div className="text-right">
                        <div className="text-xs text-gray-400 font-medium uppercase tracking-wider">Balance Owed</div>
                        <div className="text-lg font-bold text-rose-600 dark:text-rose-400">
                          ₦{group.total_balance.toLocaleString()}
                        </div>
                      </div>
                      <div className="p-1.5 rounded-lg bg-gray-100 text-gray-500">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Itemized Orders for this Client */}
                  {isExpanded && (
                    <div className="border-t border-gray-100 bg-gray-50/50 p-4 sm:p-6 space-y-3">
                      <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Unpaid Orders for {group.client_name}
                      </h4>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="text-gray-500 uppercase tracking-wider font-semibold border-b border-gray-200 pb-2">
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
                          <tbody className="divide-y divide-gray-100">
                            {group.entries.map((entry) => (
                              <tr key={entry.id} className="hover:bg-white">
                                <td className="py-2.5 px-3 text-gray-600 whitespace-nowrap">
                                  {entry.entry_date || new Date(entry.created_at).toLocaleDateString("en-GB")}
                                </td>
                                <td className="py-2.5 px-3 whitespace-nowrap">
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-gray-100 text-gray-700">
                                    {entry.ledgerTitle}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-gray-900 font-medium">
                                  {entry.description} (x{entry.qty})
                                </td>
                                <td className="py-2.5 px-3 text-right text-gray-600">
                                  ₦{entry.price.toLocaleString()}
                                </td>
                                <td className="py-2.5 px-3 text-right font-bold text-rose-600 dark:text-rose-400">
                                  ₦{entry.balance.toLocaleString()}
                                </td>
                                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                                      entry.daysOld > 60
                                        ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                                        : entry.daysOld > 30
                                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                        : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                    }`}
                                  >
                                    {entry.daysOld}d ago
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <button
                                    onClick={() => handleOpenPaymentModal(entry)}
                                    className="px-3 py-1 bg-primary hover:bg-primary-hover text-[#ffffff] text-[11px] font-semibold rounded-lg transition shadow-xs"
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
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 uppercase tracking-wider font-semibold border-b border-gray-200">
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
              <tbody className="divide-y divide-gray-100">
                {filteredEntries.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-gray-400">
                      No unpaid orders found matching your filters.
                    </td>
                  </tr>
                ) : (
                  filteredEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap text-gray-600">
                        {entry.entry_date || new Date(entry.created_at).toLocaleDateString("en-GB")}
                      </td>
                      <td className="px-4 py-3 font-semibold text-gray-900 whitespace-nowrap">
                        {entry.client_name}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-gray-100 text-gray-700">
                          {entry.ledgerTitle}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-800 font-medium">
                        {entry.description} (x{entry.qty})
                      </td>
                      <td className="px-4 py-3 text-right text-gray-600">
                        ₦{entry.price.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-rose-600 dark:text-rose-400 text-sm">
                        ₦{entry.balance.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                            entry.daysOld > 60
                              ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                              : entry.daysOld > 30
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                              : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                          }`}
                        >
                          {entry.daysOld} days
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => handleOpenPaymentModal(entry)}
                          className="px-3 py-1.5 bg-primary hover:bg-primary-hover text-[#ffffff] text-xs font-semibold rounded-lg transition shadow-xs"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <h3 className="font-semibold text-gray-900">Record Balance Payment</h3>
              </div>
              <button
                onClick={() => setSelectedEntry(null)}
                className="p-1 rounded-lg hover:bg-gray-200 text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitPayment} className="p-6 space-y-4">
              {paymentSuccessMsg ? (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-sm flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  {paymentSuccessMsg}
                </div>
              ) : (
                <>
                  <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200 text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Client:</span>
                      <span className="font-bold text-gray-900">{selectedEntry.client_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Item:</span>
                      <span className="text-gray-800">{selectedEntry.description}</span>
                    </div>
                    <div className="flex justify-between border-t border-gray-200 pt-1.5">
                      <span className="text-gray-500">Total Price:</span>
                      <span className="text-gray-900">₦{selectedEntry.price.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between font-semibold">
                      <span className="text-rose-600 dark:text-rose-400">Current Balance:</span>
                      <span className="text-rose-600 dark:text-rose-400 font-bold">
                        ₦{selectedEntry.balance.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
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
                        className="flex-1 px-3 py-2 text-sm bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                      <button
                        type="button"
                        onClick={() => setPaymentAmount(selectedEntry.balance.toString())}
                        className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium rounded-xl transition"
                      >
                        Full Settle
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Payment Note / Reference (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Bank transfer ref #1234, cash received"
                      value={paymentNote}
                      onChange={(e) => setPaymentNote(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedEntry(null)}
                      className="px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded-xl transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingPayment}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-[#ffffff] text-xs font-semibold rounded-xl transition shadow-xs disabled:opacity-50"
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
